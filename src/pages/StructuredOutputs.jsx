export default function StructuredOutputs({ callHistory }) {
  return (
    <div className="rounded-container border border-border-default bg-background-secondary/50 p-8 text-center">
      <h3 className="mb-3 text-lg font-semibold text-text-primary">Structured Outputs</h3>
      <p className="text-text-secondary">View and manage structured data extracted from calls.</p>
      <p className="mt-2 text-xs text-text-secondary/60">
        {callHistory.length > 0 ? `${callHistory.length} calls analyzed` : 'No data available yet'}
      </p>
    </div>
  );
}
