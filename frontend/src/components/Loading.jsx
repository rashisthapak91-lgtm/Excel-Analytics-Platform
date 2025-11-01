const Loading = () => {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="relative">
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-primary-600"></div>
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-primary-400 absolute top-0 left-0 animate-pulse"></div>
      </div>
    </div>
  );
};

export default Loading;
