import { useEffect, useState } from "react";
import { Text } from "zmp-ui";
import { useI18n } from "@/i18n";

function Clock() {
  const { intlLocale } = useI18n();
  const [time, setTime] = useState("");

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const formattedTime = now.toLocaleString(intlLocale, {
        timeZone: "Asia/Ho_Chi_Minh",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
      setTime(formattedTime);
    };

    updateClock();
    const intervalId = setInterval(updateClock, 1000);
    return () => clearInterval(intervalId);
  }, [intlLocale]);

  return <Text className="font-mono">{time}</Text>;
}

export default Clock;
