import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { apiClient } from "../../api/apiClient";
import { fetchAllPages } from "../../api/apiResources";
import UserAttendanceRecord from "../Component/UserAttendanceRecord";
import styles from "./EmployeeList.module.css";

const DEFAULT_AVATAR =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 24 24' fill='%23ccc'><path d='M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z'/></svg>";

function EmployeeList() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const isAdmin = useSelector((state) => state.auth?.user?.backendRole === "ADMIN");

  const [selectedEmployee, setSelectedEmployee] = useState(null);

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        setLoading(true);
        const users = await fetchAllPages("/admin/users", { role: "EMPLOYEE" });
        setEmployees(users.map((user) => ({
          ...user,
          employeeId: user.employee?.id,
          designation: user.employee?.designation,
          phone: user.employee?.phone,
          baseSalary: user.employee?.baseSalary,
        })));
      } catch (err) {
        console.error("Error fetching data:", err);
        setErrorMsg("Failed to load employee list.");
      } finally {
        setLoading(false);
      }
    };

    fetchEmployees();
  }, []);

  const handleDeleteEmployee = async (e, emp) => {
    e.stopPropagation();

    const confirmDelete = window.confirm(
      `Permanently remove ${emp.name || emp.email} and all their employee/login data?`
    );
    if (!confirmDelete) return;

    try {
      await apiClient.delete(`/admin/users/${encodeURIComponent(emp.id)}`);
      setEmployees((prev) => prev.filter((item) => item.id !== emp.id));
      alert("Employee and all associated employee/login data removed.");
    } catch (err) {
      console.error("Delete Employee Error:", err);
      alert(err?.response?.data?.error?.message || err.message || "Failed to remove employee.");
    }
  };

  if (loading) {
    return <div className={styles.loader}>Loading Employees...</div>;
  }

  if (errorMsg) {
    return <div className={styles.error}>{errorMsg}</div>;
  }

  return (
    <div className={styles.container}>
      <h2 className={styles.heading}>All Employees</h2>

      {employees.length === 0 ? (
        <p className={styles.empty}>No employees found.</p>
      ) : (
        <div className={styles.grid}>
          {employees.map((emp) => (
            <div
              key={emp.id}
              className={styles.card}
              onClick={() => setSelectedEmployee(emp)}
              style={{ cursor: "pointer" }}
            >
              <img
                src={emp.avatar || DEFAULT_AVATAR}
                alt={emp.name || "Employee"}
                className={styles.avatar}
              />
              <h3 className={styles.name}>{emp.name || "N/A"}</h3>
              <span className={styles.designation}>
                {emp.designation || "N/A"}
              </span>

              <div className={styles.detailsGroup}>
                <p className={styles.detailItem}>
                  <strong>Email:</strong> {emp.email || "N/A"}
                </p>
                <p className={styles.detailItem}>
                  <strong>Phone:</strong> {emp.phone || "N/A"}
                </p>
                <p className={styles.detailItem}>
                  <strong>Address:</strong> {emp.address || "N/A"}
                </p>
              </div>

              {isAdmin && (
                <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
                  <button
                    className={styles.deleteBtn}
                    onClick={(e) => handleDeleteEmployee(e, emp)}
                    style={{ flex: 1 }}
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Selected Employee Profile Modal */}
      {selectedEmployee && (
        <div
          className={styles.modalOverlay}
          onClick={() => setSelectedEmployee(null)}
        >
          <div
            className={styles.modalContent}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className={styles.closeBtn}
              onClick={() => setSelectedEmployee(null)}
            >
              ✖
            </button>

            <div className={styles.modalUserHeader}>
              <img
                src={selectedEmployee.avatar || DEFAULT_AVATAR}
                alt={selectedEmployee.name}
                className={styles.modalAvatar}
              />
              <div>
                <h3 className={styles.modalUserName}>
                  {selectedEmployee.name}
                </h3>
                {selectedEmployee.designation && (
                  <span className={styles.badge}>
                    {selectedEmployee.designation}
                  </span>
                )}
                <p className={styles.modalUserEmail}>
                  📧 {selectedEmployee.email}
                </p>
              </div>
            </div>

            <UserAttendanceRecord
              employeeName={selectedEmployee.name}
              employeeEmail={selectedEmployee.email}
              employeeId={selectedEmployee.employeeId}
              userRole={isAdmin ? "admin" : "employee"}
            />
          </div>
        </div>
      )}

    </div>
  );
}

export default EmployeeList;