// Las páginas de producto funcionan sin esto: solo destaca la tienda del aparato con el que se entra, como en la portada.
const ua = navigator.userAgent, so = navigator.userAgentData?.platform || "";
document.documentElement.dataset.aparato = /android/i.test(so || ua) ? "android" : /windows/i.test(so || ua) ? "windows" : /linux/i.test(so || ua) ? "linux" : "otro";
