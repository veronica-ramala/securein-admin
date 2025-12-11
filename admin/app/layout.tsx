import type { Metadata } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: "SecureIN Admin",
  description: "Admin control panel for SecureIN residential community management"
}

export default function RootLayout({
  children
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="bg-gray-50">
        {children}
      </body>
    </html>
  )
}
