import { ScrollViewStyleReset } from 'expo-router/html';

export default function Root({ children }) {
  return (
    <html lang="en" className="dark">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <title>AEGIS — Image Safety Platform</title>
        <ScrollViewStyleReset />

        {/* Tailwind CSS CDN */}
        <script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
        <script dangerouslySetInnerHTML={{ __html: `
          tailwind.config = {
            darkMode: "class",
            theme: {
              extend: {
                colors: {
                  aegis: {
                    bg: "#070A12",
                    bgSecondary: "#0B1020",
                    surface: "#111827",
                    surfaceSubtle: "#151B2B",
                    border: "rgba(255, 255, 255, 0.08)",
                    borderHover: "rgba(255, 255, 255, 0.16)",
                    textPrimary: "#F8FAFC",
                    textSecondary: "#94A3B8",
                    textMuted: "#64748B",
                    primary: "#2563EB",
                    accentSky: "#38BDF8",
                    success: "#34D399",
                    warning: "#F59E0B",
                    critical: "#F87171"
                  }
                },
                fontFamily: {
                  sans: ["Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
                  mono: ["JetBrains Mono", "Geist Mono", "Fira Code", "monospace"]
                }
              }
            }
          };
        ` }} />

        {/* Google Fonts: Inter & JetBrains Mono */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />

        <style dangerouslySetInnerHTML={{ __html: globalStyles }} />
      </head>
      <body className="bg-[#070A12] text-[#F8FAFC] min-h-screen flex flex-col font-sans antialiased selection:bg-blue-600 selection:text-white">
        {children}
      </body>
    </html>
  );
}

const globalStyles = `
html, body, #root {
  height: 100%;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  background-color: #070A12;
  color: #F8FAFC;
  font-family: 'Inter', sans-serif;
}

.aegis-card {
  background-color: #111827;
  border: 1px solid rgba(255, 255, 255, 0.08);
  transition: transform 180ms ease, border-color 180ms ease, background-color 180ms ease;
}

.aegis-card:hover {
  border-color: rgba(255, 255, 255, 0.16);
  background-color: #151B2B;
  transform: translateY(-2px);
}

.btn-primary {
  background-color: #2563EB;
  color: #FFFFFF;
  transition: background-color 150ms ease, opacity 150ms ease;
}

.btn-primary:hover {
  background-color: #1D4ED8;
}

.btn-primary:active {
  background-color: #1E40AF;
}

::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
::-webkit-scrollbar-track {
  background: #070A12;
}
::-webkit-scrollbar-thumb {
  background: #1F2937;
  border-radius: 3px;
}
::-webkit-scrollbar-thumb:hover {
  background: #374151;
}
`;
