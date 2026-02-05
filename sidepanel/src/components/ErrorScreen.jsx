import { Alert, Button, Card } from 'flowbite-react'
import { HiExclamation } from 'react-icons/hi'

export default function ErrorScreen({ error, onRetry }) {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md text-center">
        <div className="text-4xl mb-4">⚠️</div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Something went wrong
        </h3>
        <p className="text-gray-600 mb-6">
          {error || 'An error occurred while loading the extension.'}
        </p>
        <Button onClick={onRetry} color="blue" className="w-full">
          Try Again
        </Button>
      </Card>
    </div>
  )
}
