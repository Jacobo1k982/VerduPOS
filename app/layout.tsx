import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "next-themes";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "VerduPOS - Sistema POS para Verdulerías",
  description: "Sistema de punto de venta especializado para verdulerías, fruterías y tiendas de productos frescos. Multi-sucursal, inventario inteligente y reportes en tiempo real.",
  keywords: ["POS", "verdulería", "frutería", "punto de venta", "inventario", "ventas"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        {/* Sanitize persisted currency — ensures CRC if nothing valid is stored */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var s = JSON.parse(localStorage.getItem('verdupos-app') || '{}');
                if (!s.state || !['CRC','USD'].includes(s.state.currency)) {
                  if (!s.state) s.state = {};
                  s.state.currency = 'CRC';
                  localStorage.setItem('verdupos-app', JSON.stringify(s));
                }
              } catch(e) {}
            `,
          }}
        />
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
