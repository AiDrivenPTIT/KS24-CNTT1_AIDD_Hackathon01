import { useEffect, useState } from "react";
import { createLoan, fetchBooks, fetchHealth, fetchLoanDetail, fetchLoans, fetchMemberReport, fetchMembers, pickUpLoan, renewLoan, returnLoan } from "./api/loansApi";

const INITIAL_FORM = {
  memberId: "1",
  bookId: "1",
  borrowDate: "2026-12-24",
};

const STATUS_LABELS = {
  RESERVED: "Đã đặt",
  BORROWED: "Đang mượn",
  RETURNED: "Đã trả",
  CANCELLED: "Đã huỷ",
};

const money = (value) => `${Number(value || 0).toLocaleString("vi-VN")} VND`;

export default function App() {
  const [today, setToday] = useState("...");
  const [books, setBooks] = useState([]);
  const [members, setMembers] = useState([]);
  const [loans, setLoans] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [filters, setFilters] = useState({ status: "", keyword: "", memberId: "" });
  const [banner, setBanner] = useState(null);
  const [renewDaysByLoan, setRenewDaysByLoan] = useState({});
  const [returnConditionByLoan, setReturnConditionByLoan] = useState({});
  const [selectedHistory, setSelectedHistory] = useState(null);
  const [reportRange, setReportRange] = useState({ from: "2026-12-01", to: "2026-12-21" });
  const [reportRows, setReportRows] = useState(null);

  async function refreshList(nextFilters = filters) {
    try {
      const [healthData, loansData, membersData] = await Promise.all([
        fetchHealth(),
        fetchLoans(nextFilters),
        fetchMembers(),
      ]);
      setToday(healthData.today);
      setLoans(loansData.loans);
      setMembers(membersData.members);
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  useEffect(() => {
    refreshList();
    fetchBooks()
      .then((data) => setBooks(data.books))
      .catch((err) => setBanner({ type: "err", text: err.message }));
  }, []);

  async function handleCreate(event) {
    event.preventDefault();
    try {
      const data = await createLoan({ ...form, memberId: Number(form.memberId), bookId: Number(form.bookId) });
      setBanner({ type: "ok", text: `Đã tạo phiếu mượn #${data.loan.id}, hạn trả ${data.loan.dueDate}` });
      setForm(INITIAL_FORM);
      await refreshList();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  function changeFilter(field, value) {
    const next = { ...filters, [field]: value };
    setFilters(next);
    refreshList(next);
  }

  async function handlePickUp(loanId) {
    try {
      await pickUpLoan(loanId);
      setBanner({ type: "ok", text: `Đã nhận sách cho phiếu #${loanId}` });
      await refreshList();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleRenew(loanId) {
    const extraDays = Number(renewDaysByLoan[loanId] ?? 3);
    try {
      const data = await renewLoan(loanId, extraDays);
      setBanner({
        type: "ok",
        text: `Đã gia hạn phiếu #${loanId} đến ${data.loan.dueDate} (phạt ${money(data.fine)})`,
      });
      setSelectedHistory({ loanId, history: data.history });
      await refreshList();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleViewHistory(loanId) {
    try {
      const data = await fetchLoanDetail(loanId);
      setSelectedHistory({ loanId, history: data.history });
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleReturn(loanId) {
    const condition = returnConditionByLoan[loanId] ?? "GOOD";
    try {
      const data = await returnLoan(loanId, condition);
      setBanner({
        type: "ok",
        text: `Đã trả phiếu #${loanId} (${condition}): phạt trễ ${money(data.loan.lateFine)}, phí hỏng ${money(data.loan.damageFee)}, điểm ${data.loan.pointsChange >= 0 ? `+${data.loan.pointsChange}` : data.loan.pointsChange}`,
      });
      await refreshList();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleLoadReport(event) {
    event.preventDefault();
    try {
      const data = await fetchMemberReport(reportRange.from, reportRange.to);
      setReportRows(data.rows);
      setBanner({ type: "ok", text: `Đã tải báo cáo từ ${data.from} đến ${data.to}` });
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  return (
    <div>
      <h1>BookNest</h1>
      <div className="meta">Quản lý mượn sách thư viện · Ngày hệ thống: {today}</div>

      {banner && <div className={`banner ${banner.type}`}>{banner.text}</div>}

      <div className="card">
        <h3>Tạo phiếu mượn (đặt giữ sách)</h3>
        <form className="form-grid" onSubmit={handleCreate}>
          <select value={form.memberId} onChange={(e) => setForm({ ...form, memberId: e.target.value })}>
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.fullName} ({member.points} điểm)
              </option>
            ))}
          </select>
          <select value={form.bookId} onChange={(e) => setForm({ ...form, bookId: e.target.value })}>
            {books.map((book) => (
              <option key={book.id} value={book.id}>
                {book.title}
              </option>
            ))}
          </select>
          <label>
            Ngày hẹn lấy <input type="date" value={form.borrowDate} onChange={(e) => setForm({ ...form, borrowDate: e.target.value })} />
          </label>
          <button type="submit">Tạo phiếu</button>
        </form>
      </div>

      <div className="card">
        <div className="filter-row">
          <select value={filters.status} onChange={(e) => changeFilter("status", e.target.value)}>
            <option value="">Tất cả trạng thái</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <select value={filters.memberId} onChange={(e) => changeFilter("memberId", e.target.value)}>
            <option value="">Tất cả thành viên</option>
            {members.map((member) => (
              <option key={member.id} value={member.id}>{member.fullName}</option>
            ))}
          </select>
          <input
            placeholder="Tìm theo tên sách"
            value={filters.keyword}
            onChange={(e) => changeFilter("keyword", e.target.value)}
          />
        </div>
        <table>
          <thead>
            <tr>
              <th>ID</th><th>Sách</th><th>Thành viên</th><th>Ngày mượn</th><th>Hạn trả</th><th>Phạt</th><th>Trạng thái</th><th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loans.map((loan) => (
              <tr key={loan.id}>
                <td>{loan.id}</td>
                <td>{loan.book?.title}</td>
                <td>{loan.member?.fullName}</td>
                <td>{loan.borrowDate}</td>
                <td>{loan.dueDate}</td>
                <td>{money(loan.renewalFine + loan.lateFine)}</td>
                <td>{STATUS_LABELS[loan.status] || loan.status}</td>
                <td>
                  {loan.status === "RESERVED" && (
                    <button type="button" onClick={() => handlePickUp(loan.id)}>Nhận sách</button>
                  )}
                  {loan.status === "BORROWED" && (
                    <>
                      <span style={{ display: "inline-flex", gap: "4px", alignItems: "center", marginRight: "4px" }}>
                        <input
                          type="number"
                          min={1}
                          max={7}
                          style={{ width: "48px" }}
                          value={renewDaysByLoan[loan.id] ?? 3}
                          onChange={(e) => setRenewDaysByLoan({ ...renewDaysByLoan, [loan.id]: e.target.value })}
                        />
                        <button type="button" onClick={() => handleRenew(loan.id)}>Gia hạn</button>
                      </span>
                      <span style={{ display: "inline-flex", gap: "4px", alignItems: "center", marginRight: "4px" }}>
                        <select
                          value={returnConditionByLoan[loan.id] ?? "GOOD"}
                          onChange={(e) => setReturnConditionByLoan({ ...returnConditionByLoan, [loan.id]: e.target.value })}
                        >
                          <option value="GOOD">Bình thường</option>
                          <option value="MINOR_DAMAGE">Hỏng nhẹ</option>
                        </select>
                        <button type="button" onClick={() => handleReturn(loan.id)}>Trả sách</button>
                      </span>
                    </>
                  )}
                  <button type="button" onClick={() => handleViewHistory(loan.id)}>Lịch sử</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {selectedHistory && (
          <div style={{ marginTop: "12px", paddingTop: "12px", borderTop: "1px solid #ddd" }}>
            <h4>Lịch sử gia hạn phiếu #{selectedHistory.loanId}</h4>
            {selectedHistory.history.length === 0 ? (
              <p>Phiếu này chưa có lịch sử gia hạn.</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Hạn cũ</th><th>Hạn mới</th><th>Số ngày thêm</th><th>Phạt</th><th>Ngày thực hiện</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedHistory.history.map((item) => (
                    <tr key={item.id}>
                      <td>{item.oldDueDate}</td>
                      <td>{item.newDueDate}</td>
                      <td>{item.extraDays}</td>
                      <td>{money(item.fine)}</td>
                      <td>{item.createdAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      <div className="card">
        <h3>Báo cáo theo thành viên</h3>
        <form className="filter-row" onSubmit={handleLoadReport}>
          <label>
            Từ ngày <input type="date" value={reportRange.from} onChange={(e) => setReportRange({ ...reportRange, from: e.target.value })} />
          </label>
          <label>
            Đến ngày <input type="date" value={reportRange.to} onChange={(e) => setReportRange({ ...reportRange, to: e.target.value })} />
          </label>
          <button type="submit">Xem báo cáo</button>
        </form>
        {reportRows && (
          reportRows.length === 0 ? (
            <p>Không có phiếu đã trả trong khoảng ngày này.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Mã TV</th><th>Thành viên</th><th>Số phiếu đã trả</th><th>Số phiếu trả trễ</th><th>Tổng phạt</th>
                </tr>
              </thead>
              <tbody>
                {reportRows.map((row) => (
                  <tr key={row.memberId}>
                    <td>{row.memberId}</td>
                    <td>{row.memberName}</td>
                    <td>{row.returnedCount}</td>
                    <td>{row.lateCount}</td>
                    <td>{money(row.totalFine)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        )}
      </div>
    </div>
  );
}
