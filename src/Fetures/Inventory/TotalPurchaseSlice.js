import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { apiClient, getApiErrorMessage } from "../../api/apiClient";
import { fetchAllPages } from "../../api/apiResources";

const rejectRequest = (error, rejectWithValue) =>
  rejectWithValue(getApiErrorMessage(error));

export const fetchTotalPurchase = createAsyncThunk(
  "totalPurchase/fetchTotalPurchase",
  async (_options, { rejectWithValue }) => {
    try {
      return await fetchAllPages("/purchases");
    } catch (error) {
      return rejectRequest(error, rejectWithValue);
    }
  }
);

export const deletePurchaseTransaction = createAsyncThunk(
  "totalPurchase/deletePurchaseTransaction",
  async (id, { rejectWithValue }) => {
    try {
      await apiClient.delete(`/purchases/${encodeURIComponent(id)}`);
      return id;
    } catch (error) {
      return rejectRequest(error, rejectWithValue);
    }
  }
);

export const renamePurchaseSupplier = createAsyncThunk(
  "totalPurchase/renamePurchaseSupplier",
  async ({ currentName, newName }, { rejectWithValue }) => {
    try {
      await apiClient.patch("/purchases/suppliers", { currentName, newName });
      return { currentName, newName };
    } catch (error) {
      return rejectRequest(error, rejectWithValue);
    }
  }
);

export const deletePurchaseSupplier = createAsyncThunk(
  "totalPurchase/deletePurchaseSupplier",
  async (supplierName, { rejectWithValue }) => {
    try {
      await apiClient.delete(`/purchases/suppliers/${encodeURIComponent(supplierName)}`);
      return supplierName;
    } catch (error) {
      return rejectRequest(error, rejectWithValue);
    }
  }
);

export const clearAllPurchaseData = createAsyncThunk(
  "totalPurchase/clearAllPurchaseData",
  async (_unused, { rejectWithValue }) => {
    try {
      await apiClient.delete("/purchases");
      return true;
    } catch (error) {
      return rejectRequest(error, rejectWithValue);
    }
  }
);

const totalPurchaseSlice = createSlice({
  name: "totalPurchase",
  initialState: { items: [], loading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchTotalPurchase.pending, (state, action) => {
        if (!action.meta.arg?.silent) state.loading = true;
        state.error = null;
      })
      .addCase(fetchTotalPurchase.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchTotalPurchase.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(deletePurchaseTransaction.fulfilled, (state, action) => {
        state.items = state.items.filter((item) => item.id !== action.payload);
      })
      .addCase(renamePurchaseSupplier.fulfilled, (state, action) => {
        state.items = state.items.map((item) => item.supplierName === action.payload.currentName
          ? { ...item, supplierName: action.payload.newName }
          : item);
      })
      .addCase(deletePurchaseSupplier.fulfilled, (state, action) => {
        state.items = state.items.filter((item) => item.supplierName !== action.payload);
      })
      .addCase(clearAllPurchaseData.fulfilled, (state) => {
        state.items = [];
      })
      .addMatcher(
        (action) => [
          deletePurchaseTransaction.rejected.type,
          renamePurchaseSupplier.rejected.type,
          deletePurchaseSupplier.rejected.type,
          clearAllPurchaseData.rejected.type,
        ].includes(action.type),
        (state, action) => { state.error = action.payload; }
      );
  },
});

export default totalPurchaseSlice.reducer;
