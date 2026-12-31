// Kept out of the "use client" theme toggle: the layout is a server component,
// and a value exported from a client module reaches it only as a reference,
// not as the string itself.
export const THEME_STORAGE_KEY = "sss-theme";

export const THEME_SCRIPT = `try{if(localStorage.getItem("${THEME_STORAGE_KEY}")==="light"){document.documentElement.classList.remove("dark")}}catch(e){}`;
