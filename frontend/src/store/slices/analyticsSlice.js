import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import analyticsService from '../../services/analyticsService';

const initialState = {
  analyses: [],
  currentAnalysis: null,
  chartData: null,
  isLoading: false,
  error: null,
};

// Generate chart
export const generateChart = createAsyncThunk(
  'analytics/generateChart',
  async (chartData, thunkAPI) => {
    try {
      const response = await analyticsService.generateChart(chartData);
      return response;
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Failed to generate chart';
      return thunkAPI.rejectWithValue(message);
    }
  }
);

// Get user analyses
export const getUserAnalyses = createAsyncThunk(
  'analytics/getUserAnalyses',
  async (params, thunkAPI) => {
    try {
      const response = await analyticsService.getUserAnalyses(params);
      return response;
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Failed to fetch analyses';
      return thunkAPI.rejectWithValue(message);
    }
  }
);

// Get analysis details
export const getAnalysisDetails = createAsyncThunk(
  'analytics/getDetails',
  async (analysisId, thunkAPI) => {
    try {
      const response = await analyticsService.getAnalysisDetails(analysisId);
      return response;
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Failed to fetch analysis';
      return thunkAPI.rejectWithValue(message);
    }
  }
);

// Export chart
export const exportChart = createAsyncThunk(
  'analytics/exportChart',
  async ({ analysisId, format, dataUrl }, thunkAPI) => {
    try {
      const response = await analyticsService.exportChart(analysisId, format, dataUrl);
      return response;
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Failed to export chart';
      return thunkAPI.rejectWithValue(message);
    }
  }
);

// Delete analysis
export const deleteAnalysis = createAsyncThunk(
  'analytics/delete',
  async (analysisId, thunkAPI) => {
    try {
      await analyticsService.deleteAnalysis(analysisId);
      return analysisId;
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Failed to delete analysis';
      return thunkAPI.rejectWithValue(message);
    }
  }
);

const analyticsSlice = createSlice({
  name: 'analytics',
  initialState,
  reducers: {
    setChartData: (state, action) => {
      state.chartData = action.payload;
    },
    clearAnalysis: (state) => {
      state.currentAnalysis = null;
      state.chartData = null;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Generate chart
      .addCase(generateChart.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(generateChart.fulfilled, (state, action) => {
        state.isLoading = false;
        state.currentAnalysis = action.payload.analysis;
        state.analyses.unshift(action.payload.analysis);
      })
      .addCase(generateChart.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Get user analyses
      .addCase(getUserAnalyses.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(getUserAnalyses.fulfilled, (state, action) => {
        state.isLoading = false;
        state.analyses = action.payload.analyses;
      })
      .addCase(getUserAnalyses.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Get analysis details
      .addCase(getAnalysisDetails.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(getAnalysisDetails.fulfilled, (state, action) => {
        state.isLoading = false;
        state.currentAnalysis = action.payload;
      })
      .addCase(getAnalysisDetails.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Delete analysis
      .addCase(deleteAnalysis.fulfilled, (state, action) => {
        state.analyses = state.analyses.filter(analysis => analysis.id !== action.payload);
      });
  },
});

export const { setChartData, clearAnalysis, clearError } = analyticsSlice.actions;
export default analyticsSlice.reducer;
