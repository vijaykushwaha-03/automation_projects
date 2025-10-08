import "./globals.css";

export const metadata = {
  title: "My Music App",
  description: "Personal collaborative music streaming and chat application",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning={true}>
      <body className="font-sans antialiased">
        {children}
      </body>
    </html>
  );
}

