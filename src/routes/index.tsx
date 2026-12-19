import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { PortfolioCard } from "@/components/portfolio/PortfolioCard";

const title = "ملف الأداء الوظيفي — أ. فاطمة سعيد الزهراني";
const description =
  "ملف الأداء الوظيفي التفاعلي لمعلمة الفيزياء أ. فاطمة سعيد الزهراني: أحد عشر معيارًا، ولكل معيار باركود يفتح شواهده.";

export const Route = createFileRoute("/")({
  validateSearch: z.object({ card: z.number().default(0).catch(0) }),
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { card } = Route.useSearch();
  const navigate = Route.useNavigate();
  return <PortfolioCard page={card} onPage={(page) => { navigate({ to: "/", search: { card: page }, resetScroll: true }); }} />;
}
