export default function Footer() {
  return (
    <footer>
      <div className="max-w-7xl mx-auto px-4 sm:px-0">
        <div
          className="
          bg-white
          shadow-md
          rounded-2xl
          px-6
          py-4
          flex
          flex-col
          sm:flex-row
          items-center
          justify-between
          gap-2
        "
        >
          {/* RIGHT */}
          <p className="text-xs text-gray-500 text-center sm:text-right">
            © {new Date().getFullYear()} SmartFert. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
