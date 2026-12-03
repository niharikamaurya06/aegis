import React from 'react';

export default function ConfidenceMeter({
  likelihood = 'HIGH',
  confidence = 87,
  band = 'High likelihood of AI editing',
  explanation
}) {
  const getLikelihoodBadge = () => {
    switch (likelihood.toUpperCase()) {
      case 'HIGH':
        return {
          text: 'HIGH',
          pillClass: 'bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error',
          barColor: 'bg-light-error dark:bg-dark-error',
          barWidth: `${Math.max(12, Math.min(100, confidence))}%`
        };
      case 'MODERATE':
      case 'MEDIUM':
        return {
          text: 'MODERATE',
          pillClass: 'bg-warning text-on-warning',
          barColor: 'bg-warning',
          barWidth: `${Math.max(12, Math.min(100, confidence))}%`
        };
      default:
        return {
          text: 'LOW',
          pillClass: 'bg-success text-on-success',
          barColor: 'bg-success',
          barWidth: `${Math.max(8, Math.min(100, confidence))}%`
        };
    }
  };

  const badgeInfo = getLikelihoodBadge();

  return (
    <div className="w-full space-y-gutter-md">
      <div className="p-gutter-md rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant space-y-gutter-sm">
        <div className="flex justify-between items-center gap-gutter-sm">
          <span className="text-label-sm font-mono uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Manipulation likelihood
          </span>
          <span className={`px-3 py-0.5 rounded-full text-label-sm font-mono ${badgeInfo.pillClass}`}>
            {badgeInfo.text}
          </span>
        </div>

        <div className="space-y-gutter-xs">
          <div className="flex justify-between text-body-md">
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Classifier confidence
            </span>
            <span className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {confidence}%
            </span>
          </div>

          <div className="w-full h-2.5 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest overflow-hidden">
            <div
              className={`h-full ${badgeInfo.barColor} transition-all duration-500`}
              style={{ width: badgeInfo.barWidth }}
            />
          </div>

          <div className="flex justify-between text-label-sm font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant pt-0.5">
            <span>Low</span>
            <span>Moderate</span>
            <span>High</span>
          </div>
        </div>
      </div>

      <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant p-gutter-md rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
        {explanation ||
          'Several visual patterns are consistent with AI-generated or manipulated imagery. This analysis should be treated as an indicator rather than definitive proof.'}
      </p>
    </div>
  );
}
