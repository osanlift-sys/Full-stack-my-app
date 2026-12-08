import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { deletePurchaseItem, fetchTotalPurchase, updatePurchaseItem } from '../../Fetures/Inventory/TotalPurchaseSlice';
import styles from './TotalPurchase.module.css';

function TotalPurchase() {
  const dispatch = useDispatch();
  const purchaseState = useSelector((state) => state.totalPurchase);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const rawItems = purchaseState?.items || [];
  const loading = purchaseState?.loading;
  const error = purchaseState?.error;

  // Local Editable Items State
  const [items, setItems] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [editFormData, setEditFormData] = useState({});
  const [deletingId, setDeletingId] = useState(null);

  // Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('');
  const [selectedDay, setSelectedDay] = useState('');

  useEffect(() => {
    dispatch(fetchTotalPurchase());
  }, [dispatch]);

  useEffect(() => {
    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible' && !editingId && !deletingId) {
        dispatch(fetchTotalPurchase({ silent: true }));
      }
    };
    const interval = window.setInterval(refreshIfVisible, 30000);
    document.addEventListener('visibilitychange', refreshIfVisible);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', refreshIfVisible);
    };
  }, [dispatch, editingId, deletingId]);

  // Redux store data syncs with local state
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItems(rawItems);
  }, [rawItems]);

  // তারিখ ফরম্যাট হেলপার ফাংশন
  const getItemDateObject = (itemDate) => {
    if (!itemDate) return null;
    if (itemDate?.seconds) {
      return new Date(itemDate.seconds * 1000);
    }
    return new Date(itemDate);
  };

  // ডাটা ফিল্টারিং লজিক
  const filteredItems = items.filter((item) => {
    const itemName = (item.ItemsName || item.itemName || item.name || '').toLowerCase();
    const matchesName = itemName.includes(searchTerm.toLowerCase());

    const itemDateObj = getItemDateObject(item.date || item.createdAt);

    let matchesDate = true;
    let matchesMonth = true;
    let matchesDay = true;

    if (itemDateObj && !isNaN(itemDateObj)) {
      const formattedItemDate = itemDateObj.toISOString().split('T')[0];
      if (selectedDate) matchesDate = formattedItemDate === selectedDate;
      if (selectedMonth) matchesMonth = (itemDateObj.getMonth() + 1).toString() === selectedMonth;
      if (selectedDay) {
        const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        matchesDay = dayNames[itemDateObj.getDay()] === selectedDay;
      }
    } else if (selectedDate || selectedMonth || selectedDay) {
      return false;
    }

    return matchesName && matchesDate && matchesMonth && matchesDay;
  });

  // Total Amounts Calculation
  const totalPurchaseAmount = filteredItems.reduce(
    (total, item) => total + (Number(item?.UnitPrice || item?.price) || 0) * (Number(item?.QTY || item?.quantity) || 0),
    0
  );

  const totalSellingAmount = filteredItems.reduce(
    (total, item) => total + (Number(item?.SalingPrice || item?.sellingPrice || item?.SellingPrice) || 0) * (Number(item?.QTY || item?.quantity) || 0),
    0
  );

  // Edit Handlers
  const handleEditClick = (item, index) => {
    const id = item.id || index;
    setEditingId(id);
    setEditFormData({
      itemName: item.ItemsName || item.itemName || item.name || '',
      quantity: item.QTY || item.quantity || 0,
      unitPrice: item.UnitPrice || item.price || 0,
      sellingPrice: item.SalingPrice || item.sellingPrice || item.SellingPrice || 0,
    });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setEditFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSave = (id, index) => {
    const updatedFields = {
      ItemsName: editFormData.itemName,
      itemName: editFormData.itemName,
      QTY: Number(editFormData.quantity),
      quantity: Number(editFormData.quantity),
      UnitPrice: Number(editFormData.unitPrice),
      price: Number(editFormData.unitPrice),
      SalingPrice: Number(editFormData.sellingPrice),
      sellingPrice: Number(editFormData.sellingPrice),
      SellingPrice: Number(editFormData.sellingPrice),
    };

    // Persist the updated purchase through Redux.
    if (id && typeof id === 'string') {
      dispatch(updatePurchaseItem({ id, updatedFields }));
    }

    // Local State Update
    setItems((prevItems) =>
      prevItems.map((item, idx) => {
        if ((item.id && item.id === id) || idx === index) {
          return {
            ...item,
            ...updatedFields,
          };
        }
        return item;
      })
    );

    setEditingId(null);
  };

  const handleCancel = () => {
    setEditingId(null);
  };

  const handleDelete = (item) => {
    if (!item.id) {
      alert('This purchase record cannot be deleted because it has no record ID.');
      return;
    }

    const itemName = item.ItemsName || item.itemName || item.name || 'this purchase record';
    if (!window.confirm(`Are you sure you want to delete "${itemName}"?`)) return;

    setDeletingId(item.id);
    dispatch(deletePurchaseItem(item.id))
      .unwrap()
      .then(() => {
        if (editingId === item.id) setEditingId(null);
      })
      .catch((deleteError) => {
        alert(`Failed to delete purchase record: ${deleteError}`);
      })
      .finally(() => {
        setDeletingId(null);
      });
  };

  if (loading && !rawItems.length) return <div className={styles.loadingState}>⏳ Loading Purchase Inventory...</div>;
  if (error && !rawItems.length) return <div className={styles.errorState}>⚠️ Error: {error}</div>;

  return (
    <div className={styles.purchaseContainer}>
      <div className={styles.purchaseHeader}>
        <h2>🛍️ Total Purchase Inventory</h2>
        <p>Track purchased inventory items, filter by date/month, and monitor expenditure & sales projection</p>
      </div>
      {error ? <p role="alert" style={{ color: "#b91c1c" }}>Inventory refresh failed: {error}</p> : null}

      {/* KPI Cards */}
      <div className={styles.summaryCards}>
        <div className={styles.card}>
          <h4>Total Purchase Cost</h4>
          <h3>BDT {totalPurchaseAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</h3>
        </div>
        <div className={styles.card}>
          <h4>Total Selling Value</h4>
          <h3>BDT {totalSellingAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</h3>
        </div>
      </div>

      {/* Filter Bar Section */}
      <div className={styles.filterCard}>
        <div className={styles.filterGrid}>
          <div className={styles.filterItem}>
            <label>🔍 Search Item:</label>
            <input
              type="text"
              placeholder="Item name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className={styles.filterItem}>
            <label>📅 Specific Date:</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>

          <div className={styles.filterItem}>
            <label>🗓️ Month:</label>
            <select value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)}>
              <option value="">All Months</option>
              <option value="1">January</option>
              <option value="2">February</option>
              <option value="3">March</option>
              <option value="4">April</option>
              <option value="5">May</option>
              <option value="6">June</option>
              <option value="7">July</option>
              <option value="8">August</option>
              <option value="9">September</option>
              <option value="10">October</option>
              <option value="11">November</option>
              <option value="12">December</option>
            </select>
          </div>

          <div className={styles.filterItem}>
            <label>📆 Day:</label>
            <select value={selectedDay} onChange={(e) => setSelectedDay(e.target.value)}>
              <option value="">All Days</option>
              <option value="Sunday">Sunday</option>
              <option value="Monday">Monday</option>
              <option value="Tuesday">Tuesday</option>
              <option value="Wednesday">Wednesday</option>
              <option value="Thursday">Thursday</option>
              <option value="Friday">Friday</option>
              <option value="Saturday">Saturday</option>
            </select>
          </div>

          <div className={`${styles.filterItem} ${styles.btnBox}`}>
            <button
              className={styles.resetBtn}
              onClick={() => {
                setSearchTerm('');
                setSelectedDate('');
                setSelectedMonth('');
                setSelectedDay('');
              }}
            >
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {/* Modern Data Table */}
      <div className={styles.tableWrapper}>
        <table className={styles.purchaseTable}>
          <thead>
            <tr>
              <th className={styles.textCenter} style={{ width: '110px' }}>Date</th>
              <th>Item Description</th>
              <th className={styles.textCenter} style={{ width: '90px' }}>QTY</th>
              <th className={styles.textRight}>Purchase Price</th>
              <th className={styles.textRight}>Selling Price</th>
              <th className={styles.textRight}>Total Purchase</th>
              <th className={styles.textCenter} style={{ width: '130px' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredItems.length > 0 ? (
              filteredItems.map((item, index) => {
                const currentId = item.id || index;
                const isEditing = editingId === currentId;
                const dateObj = getItemDateObject(item.date || item.createdAt);
                const formattedDate = dateObj && !isNaN(dateObj) ? dateObj.toLocaleDateString() : 'N/A';

                const unitPrice = Number(item.UnitPrice || item.price) || 0;
                const sellingPrice = Number(item.SalingPrice || item.sellingPrice || item.SellingPrice) || 0;
                const qty = Number(item.QTY || item.quantity) || 0;

                return (
                  <tr key={currentId}>
                    <td className={`${styles.textCenter} ${styles.bold}`}>{formattedDate}</td>
                    
                    {/* Item Description */}
                    <td>
                      {isEditing ? (
                        <input
                          type="text"
                          name="itemName"
                          value={editFormData.itemName}
                          onChange={handleInputChange}
                          className={styles.editInput}
                        />
                      ) : (
                        item.ItemsName || item.itemName || item.name || 'Unnamed Item'
                      )}
                    </td>

                    {/* Quantity */}
                    <td className={styles.textCenter}>
                      {isEditing ? (
                        <input
                          type="number"
                          name="quantity"
                          value={editFormData.quantity}
                          onChange={handleInputChange}
                          className={`${styles.editInput} ${styles.textCenter}`}
                        />
                      ) : (
                        qty
                      )}
                    </td>

                    {/* Unit Purchase Price */}
                    <td className={styles.textRight}>
                      {isEditing ? (
                        <input
                          type="number"
                          name="unitPrice"
                          value={editFormData.unitPrice}
                          onChange={handleInputChange}
                          className={`${styles.editInput} ${styles.textRight}`}
                        />
                      ) : (
                        `BDT ${unitPrice.toFixed(2)}`
                      )}
                    </td>

                    {/* Selling Price */}
                    <td className={`${styles.textRight} ${styles.bold}`}>
                      {isEditing ? (
                        <input
                          type="number"
                          name="sellingPrice"
                          value={editFormData.sellingPrice}
                          onChange={handleInputChange}
                          className={`${styles.editInput} ${styles.textRight}`}
                        />
                      ) : (
                        `BDT ${sellingPrice.toFixed(2)}`
                      )}
                    </td>

                    {/* Total Purchase Cost */}
                    <td className={`${styles.textRight} ${styles.bold}`}>
                      BDT {(unitPrice * qty).toFixed(2)}
                    </td>

                    {/* Actions */}
                    <td className={styles.textCenter}>
                      {isEditing ? (
                        <div className={styles.actionBtnGroup}>
                          <button
                            onClick={() => handleSave(item.id, index)}
                            className={styles.saveBtn}
                          >
                            Save
                          </button>
                          <button onClick={handleCancel} className={styles.cancelBtn}>
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className={styles.actionBtnGroup}>
                          <button
                            onClick={() => handleEditClick(item, index)}
                            className={styles.editBtn}
                          >
                            ✏️ Edit
                          </button>
                          <button
                            onClick={() => handleDelete(item)}
                            className={styles.deleteBtn}
                            disabled={!item.id || deletingId === item.id}
                          >
                            {deletingId === item.id ? 'Deleting...' : '🗑️ Delete'}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="7" className={styles.noData}>
                  No purchase records matched your filters.
                </td>
              </tr>
            )}
          </tbody>
          {filteredItems.length > 0 && (
            <tfoot>
              <tr>
                <td colSpan="5" className={`${styles.textRight} ${styles.bold}`}>
                  Grand Total Purchase:
                </td>
                <td className={`${styles.textRight} ${styles.bold} ${styles.textPrimary}`}>
                  BDT {totalPurchaseAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </td>
                <td></td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}

export default TotalPurchase;