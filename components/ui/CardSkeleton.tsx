export default function CardSkeleton() {
  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-gray-200 to-gray-300 px-6 py-4 animate-pulse">
        <div className="h-6 bg-gray-400 rounded w-1/3"></div>
      </div>

      {/* Body */}
      <div className="p-6 space-y-6">
        {/* Grid Items */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="h-3 bg-gray-200 rounded w-1/4 animate-pulse"></div>
              <div className="h-4 bg-gray-300 rounded w-3/4 animate-pulse"></div>
            </div>
          ))}
        </div>

        {/* Notes Section */}
        <div className="space-y-2">
          <div className="h-3 bg-gray-200 rounded w-1/6 animate-pulse"></div>
          <div className="bg-gray-100 rounded-md p-4 space-y-2">
            <div className="h-3 bg-gray-200 rounded animate-pulse"></div>
            <div className="h-3 bg-gray-200 rounded w-5/6 animate-pulse"></div>
            <div className="h-3 bg-gray-200 rounded w-4/6 animate-pulse"></div>
          </div>
        </div>

        {/* Timestamps */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-gray-200">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="h-3 bg-gray-200 rounded w-1/3 animate-pulse"></div>
              <div className="h-3 bg-gray-300 rounded w-2/3 animate-pulse"></div>
            </div>
          ))}
        </div>

        {/* Button */}
        <div className="pt-4">
          <div className="h-12 bg-gray-300 rounded-md animate-pulse"></div>
        </div>
      </div>
    </div>
  );
}
