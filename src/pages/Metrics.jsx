import { TrendingUp, BarChart3 } from 'lucide-react';

export default function Metrics({ callHistory }) {
  const totalCalls = callHistory.length;
  const totalDuration = callHistory.reduce((sum, call) => sum + call.duration, 0);
  const avgDuration = totalCalls > 0 ? Math.floor(totalDuration / totalCalls) : 0;
  const successRate = totalCalls > 0 ? 100 : 0; // All calls in history are successful

  const formatDuration = (seconds) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hrs > 0) {
      return `${hrs}h ${mins}m ${secs}s`;
    }
    return `${mins}m ${secs}s`;
  };

  const MetricCard = ({ title, value, unit, change, icon: Icon }) => (
    <div className="rounded-container border border-border-default bg-background-secondary/50 p-5 shadow-fin-soft">
      <div className="mb-3 flex items-center justify-between">
        <p className="m-0 text-xs text-text-secondary">{title}</p>
        {Icon && <Icon size={20} className="text-accent-primary" />}
      </div>
      <div className="mb-3 flex items-baseline gap-1.5">
        <span className="text-2xl font-bold text-accent-primary">{value}</span>
        {unit && <span className="text-xs text-text-secondary">{unit}</span>}
      </div>
      {change && (
        <div className="flex items-center gap-1 text-xs text-accent-primary">
          <TrendingUp size={12} />
          <span>{change}</span>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Metrics Cards */}
      <div className="grid grid-cols-4 gap-3">
        <MetricCard
          icon={BarChart3}
          title="Total Calls"
          value={totalCalls.toString()}
          change={totalCalls > 0 ? `+${totalCalls} calls` : 'No calls yet'}
        />
        <MetricCard
          icon={BarChart3}
          title="Avg Duration"
          value={formatDuration(avgDuration)}
          change={totalCalls > 0 ? `+${Math.floor(avgDuration)}s avg` : 'N/A'}
        />
        <MetricCard
          icon={BarChart3}
          title="Total Duration"
          value={formatDuration(totalDuration)}
          change={totalCalls > 0 ? `${totalCalls} calls` : 'No data'}
        />
        <MetricCard
          icon={BarChart3}
          title="Success Rate"
          value={successRate.toFixed(1) + '%'}
          change={totalCalls > 0 ? `${totalCalls}/${totalCalls} successful` : 'N/A'}
        />
      </div>

      {/* Call Success and Chart */}
      <div className="flex gap-8">
        {/* Call Success */}
        <div className="flex-shrink-0" style={{ width: '280px' }}>
          <h4 className="mb-5 text-base font-semibold text-text-primary">Call Success</h4>
          <div className="mb-4">
            <div className="mb-2 text-5xl font-bold text-accent-primary leading-none">
              {successRate.toFixed(0)}%
            </div>
            <div className="text-xs">
              <span className="text-text-primary">{totalCalls > 0 ? '100.0%' : 'No data'}</span>
              <span className="ml-2 text-text-secondary">
                {totalCalls > 0 ? 'All calls successful' : 'Make your first call'}
              </span>
            </div>
          </div>
        </div>

        {/* Chart */}
        <div className="flex-1">
          <h4 className="mb-5 text-base font-semibold text-text-primary">Call Activity</h4>
          {callHistory.length > 0 ? (
            <div className="rounded-container border border-border-default bg-background-secondary/50 p-5 shadow-fin-soft">
              <svg viewBox="0 0 1200 300" className="mb-4 h-56 w-full">
                <line x1="0" y1="250" x2="1200" y2="250" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
                <line x1="0" y1="200" x2="1200" y2="200" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
                <line x1="0" y1="150" x2="1200" y2="150" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
                <line x1="0" y1="100" x2="1200" y2="100" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
                <line x1="0" y1="50" x2="1200" y2="50" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />

                {/* Generate chart line based on call history */}
                {callHistory.length > 0 && (
                  <polyline
                    points={callHistory.map((call, idx) => {
                      const x = (idx / (callHistory.length - 1 || 1)) * 1200;
                      const y = 250 - (call.duration / 300) * 200; // Scale duration to chart
                      return `${x},${y}`;
                    }).join(' ')}
                    fill="none"
                    stroke="#4D4DFF"
                    strokeWidth="2.5"
                    vectorEffect="non-scaling-stroke"
                  />
                )}
              </svg>
              <div className="flex justify-between text-xs text-text-secondary">
                {callHistory.slice(-10).map((call, idx) => (
                  <span key={idx}>{new Date(call.timestamp).toLocaleDateString()}</span>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-container border border-border-default bg-accent-primary/5 p-8 text-center text-text-secondary">
              No call data yet. Start making calls to see metrics!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
