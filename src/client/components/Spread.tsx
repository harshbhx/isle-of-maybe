// A chart-room spread (UI-10.2): from 1024 px wide, a picture on the left and the paper column on the
// right, centred in the view. Narrower, only the paper column shows, exactly as before.
import type { ReactNode } from 'react';

export const Spread = ({
  art,
  children,
}: {
  art: ReactNode;
  children: ReactNode;
}) => (
  <div className="mx-auto w-full max-w-[520px] lg:grid lg:min-h-full lg:max-w-[1080px] lg:grid-cols-[minmax(0,1fr)_520px] lg:items-center lg:gap-12 lg:px-6 lg:py-6">
    <div className="hidden lg:block">{art}</div>
    <div className="flex w-full flex-col gap-3 p-3 lg:p-0">{children}</div>
  </div>
);
