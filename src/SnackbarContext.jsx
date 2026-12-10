import { useState, useContext, createContext, useEffect, useRef } from "react";
import SnackBar from "./SnackBar.jsx";

const ShowSnackBarContext = createContext();

export const SnackBarProvider = ({ children }) => {
  const [snack, setSnack] = useState({ message: "", type: "" });
  // Every message owns its dismiss timer. Without this, the timer of a message
  // still on screen would clear the message that replaced it.
  const dismissTimerRef = useRef(null);

  useEffect(
    () => () => {
      if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
    },
    [],
  );

  const ShowSnackBar = (mes, ty) => {
    setSnack({ message: mes, type: ty });
    if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
    dismissTimerRef.current = setTimeout(() => {
      setSnack({ message: "", type: "" });
      dismissTimerRef.current = null;
    }, 4500);
  };

  return (
    <ShowSnackBarContext.Provider value={{ ShowSnackBar }}>
      {children}
      <SnackBar message={snack.message} type={snack.type} />
    </ShowSnackBarContext.Provider>
  );
};

export const useSnack = () => useContext(ShowSnackBarContext);
