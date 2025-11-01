import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import uploadService from '../../services/uploadService';

const initialState = {
  uploads: [],
  currentUpload: null,
  uploadHistory: [],
  isLoading: false,
  uploadProgress: 0,
  error: null,
};

// Upload file
export const uploadFile = createAsyncThunk(
  'upload/uploadFile',
  async (file, thunkAPI) => {
    try {
      const response = await uploadService.uploadFile(file, (progress) => {
        thunkAPI.dispatch(setUploadProgress(progress));
      });
      return response;
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Upload failed';
      return thunkAPI.rejectWithValue(message);
    }
  }
);

// Get upload history
export const getUploadHistory = createAsyncThunk(
  'upload/getHistory',
  async (params, thunkAPI) => {
    try {
      const response = await uploadService.getUploadHistory(params);
      return response;
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Failed to fetch history';
      return thunkAPI.rejectWithValue(message);
    }
  }
);

// Get upload details
export const getUploadDetails = createAsyncThunk(
  'upload/getDetails',
  async (uploadId, thunkAPI) => {
    try {
      const response = await uploadService.getUploadDetails(uploadId);
      return response;
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Failed to fetch details';
      return thunkAPI.rejectWithValue(message);
    }
  }
);

// Delete upload
export const deleteUpload = createAsyncThunk(
  'upload/delete',
  async (uploadId, thunkAPI) => {
    try {
      await uploadService.deleteUpload(uploadId);
      return uploadId;
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Failed to delete upload';
      return thunkAPI.rejectWithValue(message);
    }
  }
);

const uploadSlice = createSlice({
  name: 'upload',
  initialState,
  reducers: {
    setUploadProgress: (state, action) => {
      state.uploadProgress = action.payload;
    },
    resetUpload: (state) => {
      state.currentUpload = null;
      state.uploadProgress = 0;
      state.error = null;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Upload file
      .addCase(uploadFile.pending, (state) => {
        state.isLoading = true;
        state.error = null;
        state.uploadProgress = 0;
      })
      .addCase(uploadFile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.currentUpload = action.payload.upload;
        state.uploads.unshift(action.payload.upload);
        state.uploadProgress = 100;
      })
      .addCase(uploadFile.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
        state.uploadProgress = 0;
      })
      // Get upload history
      .addCase(getUploadHistory.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(getUploadHistory.fulfilled, (state, action) => {
        state.isLoading = false;
        state.uploadHistory = action.payload.uploads;
      })
      .addCase(getUploadHistory.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Get upload details
      .addCase(getUploadDetails.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(getUploadDetails.fulfilled, (state, action) => {
        state.isLoading = false;
        state.currentUpload = action.payload;
      })
      .addCase(getUploadDetails.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Delete upload
      .addCase(deleteUpload.fulfilled, (state, action) => {
        state.uploads = state.uploads.filter(upload => upload.id !== action.payload);
        state.uploadHistory = state.uploadHistory.filter(upload => upload._id !== action.payload);
      });
  },
});

export const { setUploadProgress, resetUpload, clearError } = uploadSlice.actions;
export default uploadSlice.reducer;
