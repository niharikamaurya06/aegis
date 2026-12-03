import React from 'react';
import { Lock, Eye, UserCheck } from 'lucide-react';

export default function PrivacyNotice() {
  const items = [
    {
      icon: Lock,
      title: 'Private processing',
      text: 'Images are processed transiently and are not retained by default.'
    },
    {
      icon: Eye,
      title: 'Transparent results',
      text: 'Analysis includes confidence bands, indicators, and limitations.'
    },
    {
      icon: UserCheck,
      title: 'User controlled',
      text: 'You decide what is saved, downloaded, or compiled into a report.'
    }
  ];

  return (
    <div className="w-full pt-gutter-lg border-t border-light-outline-variant dark:border-dark-outline-variant">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
        {items.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div key={idx} className="flex items-start gap-gutter-md">
              <div className="w-9 h-9 rounded bg-light-surface-container dark:bg-dark-surface-container text-light-primary dark:text-dark-primary flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" />
              </div>
              <div className="space-y-gutter-xs">
                <h4 className="font-headline text-label-lg text-light-on-surface dark:text-dark-on-surface">
                  {item.title}
                </h4>
                <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {item.text}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
