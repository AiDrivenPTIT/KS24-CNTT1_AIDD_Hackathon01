# Quy ước dự án BookNest Library

## Lệnh
- Nạp lại dữ liệu mẫu: `Get-Content database/init.sql | mysql -u root -p` (trong `booknest-library/`)
- Chạy Backend: `.\gradlew.bat bootRun` (trong `backend/`, cổng `8080`, kiểm bằng `GET /api/health`)
- Cài và chạy Frontend: `npm install` rồi `npm run dev` (trong `frontend/`, cổng `5173`)
- Build kiểm tra Frontend: `npm run build` (trong `frontend/`, phải không lỗi)

## Cấu trúc thư mục
- `backend/src/main/java/com/booknest/controller/`: REST controllers (`/api/books`, `/api/members`, `/api/loans`, `/api/reports`)
- `backend/src/main/java/com/booknest/service/`: logic nghiệp vụ (`LoanService`)
- `backend/src/main/java/com/booknest/model/`: JPA entities (`Book`, `Member`, `Loan`, `LoanStatus`, `RenewalLog`)
- `backend/src/main/java/com/booknest/repository/`: Spring Data JPA repositories
- `frontend/src/api/loansApi.js`: gọi REST API tới Backend
- `frontend/src/App.jsx`: giao diện quản lý phiếu mượn, gia hạn, trả sách và báo cáo
- `database/init.sql`: script khởi tạo CSDL và dữ liệu mẫu

## Quy ước code
- Đặt toàn bộ tên tệp, lớp, biến, hàm, bảng và cột mới bằng tiếng Anh có nghĩa.
- Lấy ngày hệ thống qua `LoanService.getToday()` (đọc từ `BOOKNEST_TODAY=2026-12-22`), không dùng `LocalDate.now()` trong nghiệp vụ.
- Tiền là số nguyên VND; điểm thưởng là số nguyên không âm (`>= 0`).
- Lỗi API trả đúng JSON `{ "error": "..." }` qua `ApiException`: `400` (dữ liệu sai), `404` (không tìm thấy), `409` (vi phạm trạng thái/quy tắc).
- Không viết cứng `id`, ngày, số tiền hay điểm của dữ liệu mẫu trong mã nguồn.

## Không được làm
- Không sửa `BOOKNEST_TODAY` trong `.env` và không commit `.env`.
- Không sửa `sample-agent.diff` và không sửa `database/init.sql`.
- Không commit `backend/build/`, `backend/.gradle/`, `frontend/node_modules/`, `frontend/dist/`.
- Không làm hỏng các chức năng sẵn có (`GET /api/books`, `GET /api/members`, `POST /api/loans`, chặn tối đa 3 phiếu đang giữ).
