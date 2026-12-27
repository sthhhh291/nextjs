export default function EstimatePrintLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // A letter-width page on screen; the browser's own margins when printed.
  // Always light: dark mode would print pale text on white paper.
  return (
    <div className='light flex-1 bg-background text-foreground'>
      <div className='mx-auto flex w-full max-w-4xl flex-col gap-6 p-6 text-sm print:max-w-none print:p-0'>
        {children}
      </div>
    </div>
  );
}
