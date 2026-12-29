# PHIẾU NỘP BÀI – BOOKNEST LIBRARY

- **Mã đề:** 04
- **Họ và tên:** Trần Hữu Trung Phong
- **Lớp:** KS24-CNTT1
- **Link repository GitHub:** https://github.com/AiDrivenPTIT/KS24-CNTT1_AIDD_Hackathon01
- **Hệ điều hành:** Windows
- **Phiên bản Java, Node.js:** Java 17 (17.0.15), Node.js v24.14.1

---

## 1. Tài liệu chuẩn bị trước khi giao việc cho agent (mục 4.5)

```text
- Quy ước dự án: booknest-library/AGENTS.md
- Đặc tả kỹ thuật: booknest-library/docs/spec.md
- Kế hoạch triển khai: booknest-library/docs/plan.md
- Quyết định tự chọn cho trường hợp trả sách hỏng nhẹ (MINOR_DAMAGE): booknest-library/docs/spec.md, mục "3. Quy tắc tự quyết cho sách hỏng nhẹ (MINOR_DAMAGE)"
```

---

## 2. Bằng chứng chạy thật – mục 4.1 (Tìm sách, lọc theo thành viên, nhận sách)

```shell
curl.exe -s "http://localhost:8080/api/loans?keyword=harry"
curl.exe -s "http://localhost:8080/api/loans?keyword=%20%20Clean%20Code%20"
curl.exe -s "http://localhost:8080/api/loans?keyword=%20%20%20"
curl.exe -s "http://localhost:8080/api/loans?memberId=1&status=RESERVED"
curl.exe -s "http://localhost:8080/api/loans?memberId=abc"
curl.exe -s "http://localhost:8080/api/loans?memberId=999"
curl.exe -s -X POST "http://localhost:8080/api/loans/1/pickup"
curl.exe -s -X POST "http://localhost:8080/api/loans/2/pickup"
curl.exe -s -X POST "http://localhost:8080/api/loans/3/pickup"
curl.exe -s -X POST "http://localhost:8080/api/loans/5/pickup"
curl.exe -s -X POST "http://localhost:8080/api/loans/999/pickup"
```

```text
GET /api/loans?keyword=harry => HTTP 200 | loans.length=6 ids=[1,6,10,13,14,20]
GET /api/loans?keyword=%20%20Clean%20Code%20 => HTTP 200 | loans.length=3 ids=[2,9,15]
GET /api/loans?keyword=%20%20%20 => HTTP 200 | loans.length=20 ids=[1..20]
GET /api/loans?memberId=1&status=RESERVED => HTTP 200 | loans.length=2 ids=[1,19]
GET /api/loans?memberId=abc => HTTP 400 | {"error":"memberId must be a positive integer"}
GET /api/loans?memberId=999 => HTTP 404 | {"error":"Member not found"}
POST /api/loans/1/pickup => HTTP 200 | loan#1 status=BORROWED
POST /api/loans/2/pickup => HTTP 409 | {"error":"Pick-up is only allowed from borrowDate to borrowDate + 2 days"}
POST /api/loans/3/pickup => HTTP 409 | {"error":"Pick-up is only allowed from borrowDate to borrowDate + 2 days"}
POST /api/loans/5/pickup => HTTP 409 | {"error":"Only RESERVED loans can be picked up"}
POST /api/loans/999/pickup => HTTP 404 | {"error":"Loan not found"}
```

---

## 3. Bằng chứng chạy thật – mục 4.2 (Gia hạn và lịch sử)

```shell
curl.exe -s -X POST "http://localhost:8080/api/loans/5/renew" -H "Content-Type: application/json" -d "{\"extraDays\":3}"
curl.exe -s -X POST "http://localhost:8080/api/loans/6/renew" -H "Content-Type: application/json" -d "{\"extraDays\":7}"
curl.exe -s -X POST "http://localhost:8080/api/loans/7/renew" -H "Content-Type: application/json" -d "{\"extraDays\":2}"
curl.exe -s -X POST "http://localhost:8080/api/loans/9/renew" -H "Content-Type: application/json" -d "{\"extraDays\":1}"
curl.exe -s -X POST "http://localhost:8080/api/loans/10/renew" -H "Content-Type: application/json" -d "{\"extraDays\":4}"
curl.exe -s -X POST "http://localhost:8080/api/loans/10/renew" -H "Content-Type: application/json" -d "{\"extraDays\":3}"
curl.exe -s -X POST "http://localhost:8080/api/loans/5/renew" -H "Content-Type: application/json" -d "{\"extraDays\":2.5}"
curl.exe -s -X POST "http://localhost:8080/api/loans/5/renew" -H "Content-Type: application/json" -d "{\"extraDays\":\"3\"}"
curl.exe -s -X POST "http://localhost:8080/api/loans/2/renew" -H "Content-Type: application/json" -d "{\"extraDays\":2}"
curl.exe -s "http://localhost:8080/api/loans/5"
```

```text
POST /api/loans/5/renew (extraDays=3) => HTTP 200 | loan#5 due=2026-12-27 fine=0 history=[{"id":1,"loanId":5,"oldDueDate":"2026-12-24","newDueDate":"2026-12-27","extraDays":3,"fine":0,"createdAt":"2026-12-22"}]
POST /api/loans/6/renew (extraDays=7) => HTTP 200 | loan#6 due=2026-12-29 fine=15000 history=[{"id":2,"loanId":6,"oldDueDate":"2026-12-19","newDueDate":"2026-12-29","extraDays":7,"fine":15000,"createdAt":"2026-12-22"}]
POST /api/loans/7/renew (extraDays=2) => HTTP 409 | {"error":"Loan is more than 5 days overdue; return the book instead"}
POST /api/loans/9/renew (extraDays=1) => HTTP 409 | {"error":"Maximum renewal limit (2) reached"}
POST /api/loans/10/renew (extraDays=4) => HTTP 409 | {"error":"Member renewal quota (10 days on BORROWED loans) exceeded"}
POST /api/loans/10/renew (extraDays=3) => HTTP 200 | loan#10 due=2026-12-29 fine=0 history=[{"id":3,"loanId":10,"oldDueDate":"2026-12-26","newDueDate":"2026-12-29","extraDays":3,"fine":0,"createdAt":"2026-12-22"}]
POST /api/loans/5/renew (extraDays=2.5) => HTTP 400 | {"error":"extraDays must be a whole number from 1 to 7"}
POST /api/loans/5/renew (extraDays="3") => HTTP 400 | {"error":"extraDays must be a whole number from 1 to 7"}
POST /api/loans/2/renew (RESERVED) => HTTP 409 | {"error":"Only BORROWED loans can be renewed"}
GET /api/loans/5 => HTTP 200 | loan#5 due=2026-12-27 history=[{"id":1,"loanId":5,"oldDueDate":"2026-12-24","newDueDate":"2026-12-27","extraDays":3,"fine":0,"createdAt":"2026-12-22"}]
```

---

## 4. Bằng chứng chạy thật – mục 4.3 (Trả sách và báo cáo)

```shell
curl.exe -s -X POST "http://localhost:8080/api/loans/7/return" -H "Content-Type: application/json" -d "{\"condition\":\"GOOD\"}"
curl.exe -s -X POST "http://localhost:8080/api/loans/20/return" -H "Content-Type: application/json" -d "{\"condition\":\"GOOD\"}"
curl.exe -s -X POST "http://localhost:8080/api/loans/8/return" -H "Content-Type: application/json" -d "{\"condition\":\"GOOD\"}"
curl.exe -s -X POST "http://localhost:8080/api/loans/5/return" -H "Content-Type: application/json" -d "{\"condition\":\"MINOR_DAMAGE\"}"
curl.exe -s -X POST "http://localhost:8080/api/loans/11/return" -H "Content-Type: application/json" -d "{\"condition\":\"LOST\"}"
curl.exe -s -X POST "http://localhost:8080/api/loans/2/return" -H "Content-Type: application/json" -d "{\"condition\":\"GOOD\"}"
curl.exe -s -X POST "http://localhost:8080/api/loans/20/renew" -H "Content-Type: application/json" -d "{\"extraDays\":2}"
curl.exe -s "http://localhost:8080/api/reports/members?from=2026-12-01&to=2026-12-21"
curl.exe -s "http://localhost:8080/api/reports/members?from=2026-12-25&to=2026-12-01"
curl.exe -s "http://localhost:8080/api/reports/members?from=2026-02-30&to=2026-12-21"
```

```text
POST /api/loans/7/return (GOOD, trễ 7 ngày) => HTTP 200 | loan#7 status=RETURNED lateFine=33000 damageFee=0 pointsChange=-8 memberPoints=0
POST /api/loans/20/return (GOOD, đúng hạn) => HTTP 200 | loan#20 status=RETURNED lateFine=0 damageFee=0 pointsChange=10 memberPoints=10
POST /api/loans/8/return (GOOD, trễ 22 ngày, trần giá sách 79.000) => HTTP 200 | loan#8 status=RETURNED lateFine=79000 damageFee=0 pointsChange=-10 memberPoints=15
POST /api/loans/5/return (MINOR_DAMAGE, 20% của 86.000 = 17.200, -5 điểm) => HTTP 200 | loan#5 status=RETURNED lateFine=0 damageFee=17200 pointsChange=-5 memberPoints=35
POST /api/loans/11/return (condition=LOST) => HTTP 400 | {"error":"condition must be GOOD or MINOR_DAMAGE"}
POST /api/loans/2/return (RESERVED) => HTTP 409 | {"error":"Only BORROWED loans can be returned"}
POST /api/loans/20/renew (sau RETURNED) => HTTP 409 | {"error":"Only BORROWED loans can be renewed"}
GET /api/reports/members?from=2026-12-01&to=2026-12-21 => HTTP 200 | {"from":"2026-12-01","to":"2026-12-21","rows":[{"memberId":1,"memberName":"Nguyen Thu Trang","returnedCount":1,"lateCount":0,"totalFine":0},{"memberId":2,"memberName":"Le Minh Khoa","returnedCount":1,"lateCount":1,"totalFine":70000},{"memberId":3,"memberName":"Pham Bao Ngoc","returnedCount":1,"lateCount":1,"totalFine":56000},{"memberId":4,"memberName":"Tran Duc Huy","returnedCount":1,"lateCount":1,"totalFine":10000}]}
GET /api/reports/members?from=2026-12-25&to=2026-12-01 => HTTP 400 | {"error":"from must not be after to"}
GET /api/reports/members?from=2026-02-30&to=2026-12-21 => HTTP 400 | {"error":"from is not a valid calendar date"}
```

---

## 5. Phản biện mã agent – mục 4.4 (`sample-agent.diff`)

| STT | Đoạn mã lỗi | Hậu quả khi chạy thật (ví dụ bằng dữ liệu mẫu) | Cách sửa đúng |
|---|---|---|---|
| 1 | `LoanService.renewLoan`: sau `Loan loan = findLoan(loanId);` không kiểm tra trạng thái `loan.getStatus() != LoanStatus.BORROWED` | Gọi `POST /api/loans/1/renew` (`{"extraDays":3}`) trên phiếu `#1` đang `RESERVED` (hoặc `#12` `CANCELLED`, `#13` `RETURNED`) vẫn trả HTTP `200` và gia hạn thành công thay vì chặn `409 Conflict`. | Thêm ngay sau `findLoan(loanId)`: `if (loan.getStatus() != LoanStatus.BORROWED) { throw new ApiException(HttpStatus.CONFLICT, "Only BORROWED loans can be renewed"); }` |
| 2 | `LoanService.renewLoan`: `if (usedDays + extraDays >= MEMBER_RENEWAL_DAY_QUOTA)` | Thành viên `3` (`Pham Bao Ngoc`) có phiếu `#9` (`BORROWED`) đã gia hạn `7` ngày. Khi gia hạn phiếu `#10` thêm `3` ngày (`7 + 3 = 10`, hợp lệ vì quy tắc là không vượt quá 10 ngày), điều kiện `10 >= 10` bị chặn sai với mã `409`. | Đổi `>=` thành `>`: `if (usedDays + extraDays > MEMBER_RENEWAL_DAY_QUOTA)` |
| 3 | `LoanService.renewLoan`: sau khi gọi `loan.setDueDate(newDueDate);` lại ghi lịch sử bằng `log.setOldDueDate(loan.getDueDate());` | Khi gia hạn phiếu `#5` (hạn cũ `2026-12-24`) thêm `3` ngày (hạn mới `2026-12-27`), bản ghi trong `renewal_logs` bị lưu `old_due_date = 2026-12-27` trùng với `new_due_date`, làm mất hạn trả cũ thật (`2026-12-24`). | Truyền biến `oldDueDate` đã lưu trước khi cập nhật: `log.setOldDueDate(oldDueDate);` |

---

## 6. Git, phạm vi sửa và build (mục 4.5)

```text
$ git log --oneline
a0b94f6 Feat: add book return, points, minor damage rule, and member report (4.3)
a6a92d4 Feat: add loan renewal with late fine and MySQL history (4.2)
9f9339a Feat: fix book search, add member filter and loan pickup (4.1)
8cff8d0 Docs: add project conventions, specification, and implementation plan
bb04475 Initial commit: starter-kit

$ git diff --stat bb04475 HEAD
 booknest-library/AGENTS.md                         |  29 +++
 .../com/booknest/controller/LoanController.java    |  40 +++-
 .../com/booknest/controller/ReportController.java  |  25 +++
 .../main/java/com/booknest/model/RenewalLog.java   |  51 +++++
 .../com/booknest/repository/LoanRepository.java    |   2 +
 .../booknest/repository/RenewalLogRepository.java  |   9 +
 .../java/com/booknest/service/LoanService.java     | 212 ++++++++++++++++++++-
 booknest-library/docs/plan.md                      |  28 +++
 booknest-library/docs/spec.md                      |  33 ++++
 booknest-library/frontend/src/App.jsx              | 171 ++++++++++++++++-
 booknest-library/frontend/src/api/loansApi.js      |  36 +++-
 11 files changed, 627 insertions(+), 9 deletions(-)

$ git status
On branch main
nothing to commit, working tree clean

$ npm run build (trong booknest-library/frontend/)
vite v5.4.21 building for production...
✓ 32 modules transformed.
dist/index.html                   0.42 kB │ gzip:  0.29 kB
dist/assets/index-D5ARogeF.css    0.97 kB │ gzip:  0.47 kB
dist/assets/index-BYdBQH06.js   151.05 kB │ gzip: 48.50 kB
✓ built in 516ms
```

Nhận xét phạm vi sửa: Chỉ thay đổi các tệp thuộc tài liệu chuẩn bị (`AGENTS.md`, `docs/`), Backend (`controller`, `model`, `repository`, `service`), Frontend (`src/App.jsx`, `src/api/loansApi.js`) và `submission.md`. Không sửa `database/init.sql`, `sample-agent.diff`, không commit `.env`, `backend/build/`, `backend/.gradle/` hay `frontend/node_modules/`.
