export default function RootLoading() {
  return (
    <div className="min-h-screen bg-cream flex items-center justify-center px-4">
      <div className="text-center space-y-3">
        <div className="h-10 w-10 mx-auto rounded-full border-4 border-beige border-t-forest animate-spin" />
        <p className="text-sm font-medium text-brown">Loading Vbala...</p>
      </div>
    </div>
  );
}
