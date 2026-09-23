import React from 'react';

export default function ConfidenceMeter({
  likelihood = 'HIGH',
  confidence = 87,
  band = 'High likelihood of AI editing',
  explanation
}) {
  const getLikelihoodStyles = () => {
    switch (likelihood.toUpperCase()) {
      case 'HIGH':
        return {
          text: 'HIGH',
          textColor: 'text-[#F87171]',
          barColor: 'bg-[#F87171]',
          barWidth: '85%'
        };
      case 'MODERATE':
      case 'MEDIUM':
        return {
          text: 'MODERATE',
          textColor: 'text-[#F59E0B]',
          barColor: 'bg-[#F59E0B]',
          barWidth: '50%'
        };
      default:
        return {
          text: 'LOW',
          textColor: 'text-[#34D399]',
          barColor: 'bg-[#34D399]',
          barWidth: '15%'
        };
    }
  };

  const styleInfo = getLikelihoodStyles();

  return (
    <div className="w-full space-y-4">
      <div className="p-4 rounded-xl bg-[#0B1020] border border-[rgba(255,255,255,0.08)] space-y-3">
        <div className="flex justify-between items-center">
          <span className="text-xs font-mono text-[#94A3B8] uppercase">Manipulation Likelihood</span>
          <span className={`font-mono font-bold text-base ${styleInfo.textColor}`}>
            {styleInfo.text}
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-[#94A3B8]">Classifier Confidence</span>
            <span className="font-mono font-semibold text-[#F8FAFC]">{confidence}%</span>
          </div>

          <div className="w-full h-2 rounded-full bg-[#070A12] border border-[rgba(255,255,255,0.08)] overflow-hidden">
            <div className={`h-full ${styleInfo.barColor} transition-all duration-500`} style={{ width: styleInfo.barWidth }}></div>
          </div>

          <div className="flex justify-between text-[10px] font-mono text-[#64748B] pt-0.5">
            <span>Low</span>
            <span>Moderate</span>
            <span>High</span>
          </div>
        </div>
      </div>

      <p className="text-xs text-[#94A3B8] leading-relaxed bg-[#111827] p-3 rounded-lg border border-[rgba(255,255,255,0.06)]">
        {explanation || "Several visual patterns are consistent with AI-generated or manipulated imagery. This analysis should be treated as an indicator rather than definitive proof."}
      </p>
    </div>
  );
}
