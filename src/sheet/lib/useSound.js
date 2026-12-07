// React side of stoppable playback (see soundGroup in audio.js): one group per
// component. fresh() silences whatever this component was still playing and
// returns a new group to schedule into; unmounting silences it too.
import { useEffect, useMemo, useRef } from "react";
import { soundGroup } from "./audio.js";

export function useSound() {
  const ref = useRef(null);
  useEffect(() => () => { ref.current?.stop(); ref.current = null; }, []);
  return useMemo(() => ({
    fresh() { ref.current?.stop(); ref.current = soundGroup(); return ref.current; },
    stop() { ref.current?.stop(); ref.current = null; },
  }), []);
}
