export default function TestSuites({ callHistory }) {
  return (
    <div className="rounded-container border border-border-default bg-background-secondary/50 p-8 text-center">
      <h3 className="mb-3 text-lg font-semibold text-text-primary">Test Suites</h3>
      <p className="text-text-secondary">Create and manage test scenarios for your Grahm Bell assistant.</p>
      <p className="mt-2 text-xs text-text-secondary/60">
        {callHistory.length > 0 ? `${callHistory.length} calls completed` : 'No calls yet'}
      </p>
    </div>
  );
}
