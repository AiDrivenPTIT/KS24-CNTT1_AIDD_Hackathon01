# Đặc tả kỹ thuật – BookNest Library

## 1. Mục tiêu
Hoàn thiện ứng dụng `booknest-library` (Spring Boot 3 + MySQL + React/Vite) gồm sửa lỗi tìm kiếm, lọc thành viên, nhận sách, gia hạn kèm phạt và lịch sử, trả sách kèm điểm thưởng/sách hỏng nhẹ, và báo cáo theo thành viên.

## 2. Phạm vi

### Trong phạm vi
- **4.1:** Sửa tìm tên sách (không phân biệt hoa thường, bỏ khoảng trắng hai đầu, chỉ khoảng trắng coi như không tìm); lọc theo `memberId` kết hợp `status` và `keyword`; nhận sách `POST /api/loans/{id}/pickup`; cập nhật giao diện React.
- **4.2:** Gia hạn phiếu `POST /api/loans/{id}/renew` với `extraDays` nguyên `1..7`, kiểm tra trạng thái `BORROWED`, quá hạn tối đa 5 ngày, tối đa 2 lần gia hạn/phiếu, hạn mức 10 ngày/thành viên (chỉ tính phiếu `BORROWED`), tính phạt trễ có trần bằng giá sách, lưu bảng `renewal_logs` trong MySQL, xem lịch sử `GET /api/loans/{id}` và trên giao diện React.
- **4.3:** Trả sách `POST /api/loans/{id}/return` với `condition` (`GOOD` mặc định hoặc `MINOR_DAMAGE`), tính phạt trễ và điểm thưởng (không âm), áp dụng quy tắc tự quyết cho `MINOR_DAMAGE`; báo cáo `GET /api/reports/members?from=YYYY-MM-DD&to=YYYY-MM-DD` và hiển thị bảng báo cáo trên giao diện React.

### Ngoài phạm vi (không làm)
- Quản lý số lượng bản sao sách trong kho hoặc nhập/sửa/xoá sách, thành viên.
- Đăng nhập, phân quyền, thanh toán trực tuyến, xuất file Excel/PDF.
- Sửa đổi dữ liệu mẫu `database/init.sql` hoặc thay đổi `BOOKNEST_TODAY`.

## 3. Quy tắc tự quyết cho sách hỏng nhẹ (`MINOR_DAMAGE`)
- **Câu hỏi:** Khi thành viên trả sách bị hỏng nhẹ (`condition = "MINOR_DAMAGE"`), có thu phí hư hại không, thu bao nhiêu và có ảnh hưởng đến điểm thưởng không?
- **Quyết định:**
  1. Thu phí hư hại `damageFee = Math.round(book.price * 0.2)` (20% giá sách, làm tròn số nguyên VND), lưu vào cột `damage_fee`.
  2. Không cộng 10 điểm thưởng kể cả khi trả đúng hạn; đồng thời trừ 5 điểm phạt hư hại (cộng dồn với mức trừ 10 điểm nếu trễ từ 4 ngày trở lên, điểm thành viên vẫn chặn dưới tại `0`, `pointsChange = newPoints - oldPoints`).
  3. Báo cáo theo thành viên chỉ tính `totalFine = sum(renewalFine + lateFine)`, không cộng `damageFee`.
- **Lý do:** Mức phí 20% đủ bù chi phí sửa/bọc sách nhẹ mà không quá nặng như bồi thường toàn bộ giá sách; trừ nhẹ 5 điểm khuyến khích thành viên giữ gìn sách tốt hơn.
- **Ca kiểm:** Trả phiếu `#5` (sách #2 giá `86.000`, hạn `2026-12-24`, chưa trễ; thành viên 1 có `40` điểm) với `{"condition":"MINOR_DAMAGE"}` → `status = RETURNED`, `lateFine = 0`, `damageFee = 17200`, `pointsChange = -5`, thành viên 1 còn `35` điểm.

## 4. Trường hợp biên
- `keyword = "   "` (chỉ khoảng trắng): bỏ qua lọc từ khoá, trả đủ danh sách theo các bộ lọc khác.
- `memberId` là `"0"`, `"-1"`, `"abc"`, `"1.5"`: trả `400`; `memberId` hợp lệ nhưng không có trong `members`: trả `404`.
- Nhận sách (`pickup`): chỉ hợp lệ khi `borrowDate <= TODAY <= borrowDate + 2`; ngày hẹn trước `TODAY - 2` (quá hạn giữ) hoặc sau `TODAY` (chưa tới ngày hẹn) đều trả `409`.
- Gia hạn (`renew`): `extraDays` dạng chuỗi `"3"`, số thực `2.5`, thiếu, `<= 0` hoặc `> 7` → `400`; quá hạn 5 ngày vẫn gia hạn được (`newDueDate = TODAY + extraDays`), quá hạn 6 ngày trở lên → `409`; tổng `renewedDays` phiếu `BORROWED` + `extraDays == 10` vẫn hợp lệ, `> 10` → `409`.
- Trả sách (`return`): trễ 0 ngày → `+10` điểm (nếu `GOOD`); trễ 1–3 ngày → `0` điểm; trễ ≥ 4 ngày → `-10` điểm (chặn dưới `0`); phạt trễ trần bằng `book.price`; sau `RETURNED` gọi `pickup` hoặc `renew` → `409`.
- Báo cáo (`GET /api/reports/members`): thiếu `from` hoặc `to`, sai định dạng, ngày không tồn tại (`2026-02-30`), hoặc `from > to` → `400`; chỉ tính phiếu `RETURNED` có `from <= returned_date <= to`; thành viên không có phiếu trả trong khoảng không xuất hiện; sắp xếp `memberId` tăng dần.
