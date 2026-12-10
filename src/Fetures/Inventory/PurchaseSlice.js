import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { apiClient, getApiErrorMessage } from "../../api/apiClient";

export const savePurchaseData = createAsyncThunk(
  "purchase/savePurchaseData",
  async (purchase, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.post("/purchases", purchase);
      return data.purchase;
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error));
    }
  }
);

export const updatePurchaseData = createAsyncThunk(
  "purchase/updatePurchaseData",
  async ({ id, purchase }, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.patch(`/purchases/${encodeURIComponent(id)}`, purchase);
      return data.purchase;
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error));
    }
  }
);

const purchaseSlice = createSlice({
  name: "purchase",
  initialState: { loading: false, error: null, successMessage: false },
  reducers: {
    clearStatus: (state) => {
      state.error = null;
      state.successMessage = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(savePurchaseData.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.successMessage = false;
      })
      .addCase(savePurchaseData.fulfilled, (state) => {
        state.loading = false;
        state.successMessage = true;
      })
      .addCase(savePurchaseData.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(updatePurchaseData.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.successMessage = false;
      })
      .addCase(updatePurchaseData.fulfilled, (state) => {
        state.loading = false;
        state.successMessage = true;
      })
      .addCase(updatePurchaseData.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearStatus } = purchaseSlice.actions;
export default purchaseSlice.reducer;
