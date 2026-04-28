const fs = require('fs');
const { execSync } = require('child_process');

try {
  execSync('git checkout src/app/(authenticated)/comunidade/page.tsx');
  let code = fs.readFileSync('src/app/(authenticated)/comunidade/page.tsx', 'utf8');

  const target = `            {/* Feed Tabs & Filtros */}
            <div className="flex items-center justify-between gap-4 mt-2">
              <div className="flex items-center gap-1.5 p-1.5 bg-muted/20 border border-border/30 rounded-xl w-full sm:w-auto">
                {FEED_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = feedMode === tab.mode;
                  return (
                    <button
                      key={tab.mode}
                      onClick={() => setFeedMode(tab.mode)}
                      className={cn(
                        "flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2 rounded-lg text-12 font-bold tracking-tight transition-all",
                        isActive
                          ? "bg-white text-foreground shadow-sm ring-1 ring-black/5"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                      )}`;

  const replacement = `            {/* Feed Tabs & Filtros */}
            <div className="flex items-center justify-between gap-4 mt-2 w-full overflow-hidden">
              <div className="flex items-center gap-1.5 p-1.5 bg-muted/20 border border-border/30 rounded-xl w-full sm:w-auto overflow-x-auto custom-scrollbar md:overflow-visible">
                {FEED_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = feedMode === tab.mode;
                  return (
                    <button
                      key={tab.mode}
                      onClick={() => setFeedMode(tab.mode)}
                      className={cn(
                        "flex-none shrink-0 whitespace-nowrap flex items-center justify-center gap-2 px-4 sm:px-5 py-2 rounded-lg text-12 font-bold tracking-tight transition-all",
                        isActive
                          ? "bg-white text-foreground shadow-sm ring-1 ring-black/5"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                      )}`;

  if (code.includes(target)) {
      code = code.replace(target, replacement);
      fs.writeFileSync('src/app/(authenticated)/comunidade/page.tsx', code);
      console.log("SUCESSO ABSOLUTO!");
  } else {
      console.log("FALHA: TARGET NAO ENCONTRADO");
  }
} catch (e) {
  console.log("ERRO FATAL:", e.message);
}
