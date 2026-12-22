import { DiamondDivider } from "./NouveauOrnaments";
import { SITE } from "./SiteHeader";

export function SiteFooter() {
  return (
    <footer className="mx-auto mt-16 w-full max-w-6xl px-4 pb-10 text-center sm:mt-20 sm:px-8">
      <DiamondDivider />
      <p className="mt-6 text-sm text-ash">
        {SITE.name}에 실린 글의 권리는 글을 쓴 사람에게 있습니다.
      </p>
    </footer>
  );
}
