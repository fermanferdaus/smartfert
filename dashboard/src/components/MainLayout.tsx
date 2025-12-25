import type { ReactNode } from "react";
import Navbar from "./Navbar";
import Footer from "./Footer";

interface Props {
  title: string;
  children: ReactNode;
}

export default function MainLayout({ title, children }: Props) {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-800">
      <Navbar title={title} />

      <main
        className="
          max-w-7xl mx-auto
          w-full
          px-4 sm:px-0
          py-4 sm:py-6
        "
      >
        {children}
      </main>

      <Footer/>
    </div>
  );
}
