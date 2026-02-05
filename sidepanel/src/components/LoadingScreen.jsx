export default function LoadingScreen() {
  return (
    <div className="flex flex-col items-center justify-center h-full bg-gray-50">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500 mb-4"></div>
      <p className="text-gray-600">Loading AI Assistant...</p>
    </div>
  )
}
