import React, { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

export const OfflineBanner: React.FC = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 right-4 z-50 px-3.5 py-2 bg-amber-600 text-white text-xs font-medium rounded-lg shadow-lg flex items-center gap-2 no-print"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>أنت غير متصل — اليوميات المحفوظة والإدخال اليدوي يعملان، قراءة الصور تحتاج إنترنت.</span>
    </div>
  );
};
