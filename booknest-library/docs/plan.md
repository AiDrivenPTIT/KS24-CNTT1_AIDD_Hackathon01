# Kế hoạch triển khai – BookNest Library

## Bước 1: Tìm sách, lọc theo thành viên và nhận sách (mục 4.1)
- **Backend:** Cập nhật `LoanController` và `LoanService` (`listLoans` hỗ trợ `memberId`, chuẩn hoá `keyword` không phân biệt hoa thường/trim; thêm `POST /api/loans/{id}/pickup`).
- **Frontend:** Cập nhật `loansApi.js` và `App.jsx` thêm ô chọn thành viên và nút `Nhận sách` cho phiếu `RESERVED`.
- **Cách kiểm:**
  - `GET /api/loans?keyword=harry` trả các phiếu sách Harry Potter.
  - `GET /api/loans?memberId=1&status=RESERVED`, `memberId=abc` (400), `memberId=999` (404).
  - `POST /api/loans/1/pickup` (200), `#2` chưa tới ngày (409), `#3` quá hạn giữ (409), `#5` đã mượn (409), `#999` (404).

## Bước 2: Gia hạn phiếu mượn và lưu lịch sử MySQL (mục 4.2)
- **Backend & MySQL:** Tạo entity `RenewalLog` (bảng `renewal_logs`) và `RenewalLogRepository`; thêm `findByMemberIdAndStatus` vào `LoanRepository`; cài đặt `POST /api/loans/{id}/renew` và `GET /api/loans/{id}` trong `LoanController`/`LoanService`.
- **Frontend:** Thêm nút `Gia hạn` (nhập số ngày 1–7) và khu vực xem lịch sử gia hạn từng phiếu.
- **Cách kiểm:**
  - `POST /api/loans/5/renew` `{"extraDays":3}` (chưa quá hạn, phạt 0, hạn mới `2026-12-27`, lịch sử lưu `oldDueDate = 2026-12-24`).
  - `POST /api/loans/6/renew` `{"extraDays":7}` (quá hạn 3 ngày, phạt `15000`, hạn mới `2026-12-29`).
  - Quá hạn 6+ ngày (`#7`), gia hạn lần 3 (`#9`), vượt hạn mức 10 ngày (`#10` với `extraDays=4` lỗi 409, `extraDays=3` thành công 200), sai `extraDays` (`2.5`, `"3"`, `8` → 400).

## Bước 3: Trả sách, điểm thưởng, sách hỏng nhẹ và báo cáo (mục 4.3)
- **Backend:** Thêm `POST /api/loans/{id}/return` (xử lý `GOOD` và `MINOR_DAMAGE` theo đặc tả) và `GET /api/reports/members?from=...&to=...` (tạo `ReportController` hoặc trong `LoanController`, trả tổng phiếu trả, phiếu trả trễ, tổng `renewalFine + lateFine` sắp xếp theo `memberId`).
- **Frontend:** Thêm thao tác `Trả sách` (chọn tình trạng `GOOD` / `MINOR_DAMAGE`) và mục `Báo cáo theo thành viên` chọn khoảng ngày `from`/`to`.
- **Cách kiểm:**
  - Trả `#20` đúng hạn (`+10` điểm), `#6` trễ 3 ngày (`0` điểm), `#7` trễ 7 ngày (`points` về `0`, `pointsChange = -8`), `#8` trễ 22 ngày (phạt trần `79000`), `#5` `MINOR_DAMAGE` (`damageFee = 17200`, `pointsChange = -5`).
  - `GET /api/reports/members?from=2026-12-01&to=2026-12-21` (thành viên 3: 1 phiếu trả, 1 trễ, phạt `56000`).
  - `npm run build` ở `frontend/` không lỗi.

## Bước 4: Phản biện `sample-agent.diff` và hoàn thiện `submission.md`
- Ghi 3 lỗi của `sample-agent.diff` vào mục 5, chạy thật các ca 4.1–4.3 ghi vào mục 2–4, dán `git log --oneline`, `git diff --stat`, `git status`, `npm run build` vào mục 6.
