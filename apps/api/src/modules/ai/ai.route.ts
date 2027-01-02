import { Router, type Request, type Response } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import env from "../../config/env";
import { HTTP_STATUS } from "../../constants/httpStatus";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { Category } from "../category/category.model";
import { Listing } from "../listing/listing.model";

const chatSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Message is required")
    .max(1000, "Message is too long (max 1000 characters)"),
});

const router = Router();

const STOP_WORDS = new Set([
  "the", "a", "an", "i", "me", "my", "we", "you", "please", "want", "need",
  "looking", "look", "for", "find", "show", "give", "get", "buy", "sell",
  "selling", "is", "are", "there", "any", "some", "in", "at", "on", "of",
  "to", "with", "and", "or", "under", "below", "above", "over", "within",
  "budget", "price", "taka", "tk", "lakh", "lac", "hajar", "hazar", "k",
  "how", "what", "can", "do", "does", "best", "good", "cheap", "cheapest",
  "available", "listing", "listings", "item", "items", "product", "products",
  "second", "hand", "used", "new", "pre", "owned", "pre-owned",
]);

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const formatPrice = (price: number): string =>
  `৳${price.toLocaleString("en-IN")}`;

/** Parse a max budget from phrases like "under 30000", "30k", "1.5 lakh", "৳20,000". */
const parseMaxPrice = (message: string): number | undefined => {
  const lower = message.toLowerCase();

  const lakh = lower.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lac)\b/);
  if (lakh) return Math.round(Number(lakh[1]) * 100000);

  const thousand = lower.match(/(\d+(?:\.\d+)?)\s*(?:k|hajar|hazar)\b/);
  if (thousand) return Math.round(Number(thousand[1]) * 1000);

  const contextual = lower.match(
    /(?:under|below|less than|max(?:imum)?|budget(?:\s+of)?|within|up to|<=?|৳|tk\.?|taka)\s*:?\s*(\d[\d,]*)/
  );
  if (contextual) return Number(contextual[1].replace(/,/g, ""));

  const suffixed = lower.match(/(\d[\d,]*)\s*(?:tk|taka|৳)\b/);
  if (suffixed) return Number(suffixed[1].replace(/,/g, ""));

  return undefined;
};

const parseMinPrice = (message: string): number | undefined => {
  const lower = message.toLowerCase();
  const match = lower.match(
    /(?:above|over|more than|min(?:imum)?|at least|>=?)\s*:?\s*(\d[\d,]*(?:\.\d+)?)\s*(k|lakh|lac|hajar|hazar)?/
  );
  if (!match) return undefined;
  let value = Number(match[1].replace(/,/g, ""));
  if (match[2] === "lakh" || match[2] === "lac") value *= 100000;
  else if (match[2]) value *= 1000;
  return Math.round(value);
};

interface ListingSummary {
  _id: unknown;
  title: string;
  price: number;
  condition: string;
  location: string;
  images: string[];
  categoryId: unknown;
  category: string;
  description: string;
  isFeatured: boolean;
}

const FAQ: { keywords: string[]; answer: string }[] = [
  {
    keywords: ["how to buy", "how do i buy", "buying", "place an order", "checkout", "purchase"],
    answer:
      "To buy: open a listing, place an order with your shipping address, then pay securely through Stripe checkout. Once payment is confirmed, the seller ships the item and you can mark it delivered when it arrives.",
  },
  {
    keywords: ["how to sell", "how do i sell", "sell an item", "sell item", "selling", "post a listing", "create listing"],
    answer:
      "To sell: first apply to become a seller from your dashboard. After an admin approves your application, you can create listings; each listing goes live after admin approval.",
  },
  {
    keywords: ["seller approval", "become a seller", "seller application", "approved seller"],
    answer:
      "Seller approval: submit a seller application with your business name, description and NID/document reference. An admin reviews it, and once approved you can post listings and receive orders.",
  },
  {
    keywords: ["payment", "pay", "stripe", "refund"],
    answer:
      "Payments are processed securely through Stripe checkout. Your order is confirmed as soon as payment succeeds, and admins can issue a refund to the original payment method if something goes wrong.",
  },
  {
    keywords: ["review", "rating", "feedback"],
    answer:
      "You can leave a review (1-5 stars with a comment) after your order is marked delivered. Each order can be reviewed once.",
  },
  {
    keywords: ["wishlist", "save item", "favourite", "favorite"],
    answer:
      "You can save listings to your wishlist from the listing page and find them again anytime in your dashboard wishlist.",
  },
];

const matchFaq = (message: string): string | undefined => {
  const lower = message.toLowerCase();
  return FAQ.find((faq) => faq.keywords.some((k) => lower.includes(k)))?.answer;
};

const fallbackReply = (
  message: string,
  listings: ListingSummary[],
  maxPrice?: number
): string => {
  const faqAnswer = matchFaq(message);
  const parts: string[] = [];

  if (listings.length > 0) {
    const budgetText = maxPrice ? ` within ${formatPrice(maxPrice)}` : "";
    parts.push(
      `Here ${listings.length === 1 ? "is a listing" : `are ${listings.length} listings`} from Bechedaw.com that match${listings.length === 1 ? "es" : ""} your request${budgetText}:`
    );
    for (const listing of listings.slice(0, 5)) {
      parts.push(
        `• ${listing.title} — ${formatPrice(listing.price)} (${listing.condition}, ${listing.location})`
      );
    }
    parts.push("Tap a listing card below to see full details and place an order.");
  } else if (!faqAnswer) {
    parts.push(
      "I could not find any approved listings matching that right now. Try a different keyword, category, location, or a higher budget — new pre-owned items are added every day."
    );
  }

  if (faqAnswer) {
    parts.push(faqAnswer);
  }

  return parts.join("\n");
};

const askGemini = async (
  message: string,
  listings: ListingSummary[],
  categoryNames: string[]
): Promise<string | null> => {
  if (!env.GEMINI_API_KEY) return null;

  const sanitizedListings = listings.map((listing) => ({
    id: String(listing._id),
    title: listing.title,
    priceBDT: listing.price,
    condition: listing.condition,
    location: listing.location,
    category: listing.category,
    description: listing.description.slice(0, 200),
  }));

  const prompt = [
    "You are the shopping assistant for Bechedaw.com, a Bangladeshi community marketplace for pre-owned items.",
    "Answer the user's message helpfully and briefly (under 150 words). Plain text only, no markdown.",
    "CRITICAL RULES:",
    "- Only recommend listings from the LISTINGS JSON below. Never invent listings, prices, locations, or sellers.",
    "- If no listing matches, say so honestly and suggest browsing categories.",
    "- Prices are in Bangladeshi taka (BDT ).",
    "Marketplace facts: buyers place an order then pay via Stripe checkout; sellers must apply and be admin-approved before posting listings; listings go live after admin approval; reviews can be left once per delivered order.",
    `Available categories: ${categoryNames.join(", ") || "none yet"}.`,
    `LISTINGS JSON: ${JSON.stringify(sanitizedListings)}`,
    `User message: ${message}`,
  ].join("\n");

  // Try the configured model first, then known-good fallbacks: a model
  // name that is unavailable for the API key returns HTTP 404.
  const models = [
    ...new Set([
      env.GEMINI_MODEL,
      "gemini-3.5-flash-lite",
      "gemini-3.8-flash",
      "gemini-flash-lite-latest",
    ]),
  ];
  for (const model of models) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": env.GEMINI_API_KEY,
          },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.4, maxOutputTokens: 512 },
          }),
          signal: AbortSignal.timeout(15000),
        }
      );

      if (!response.ok) {
        console.error(`Gemini API error (${model}): HTTP ${response.status}`);
        continue;
      }

      const data = (await response.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const text = data.candidates?.[0]?.content?.parts
        ?.map((part) => part.text ?? "")
        .join("")
        .trim();

      if (text) return text;
    } catch (error) {
      console.error(
        `Gemini request failed (${model}):`,
        error instanceof Error ? error.message : error
      );
    }
  }
  return null;
};

// Public AI shopping assistant. Recommendations always come from real
// approved listings in the database; Gemini (when configured) only
// phrases the reply around that sanitized data.
router.post(
  "/chat",
  catchAsync(async (req: Request, res: Response) => {
    const { message } = chatSchema.parse(req.body);
    const lower = message.toLowerCase();
    const maxPrice = parseMaxPrice(message);
    const minPrice = parseMinPrice(message);

    let listings: ListingSummary[] = [];
    let categoryNames: string[] = [];

    try {
      if (mongoose.connection.readyState !== 1) {
        throw new Error("Database is not connected");
      }
      const [categories, dbLocations] = await Promise.all([
        Category.find({ isActive: true }).select("name").lean(),
        Listing.distinct("location", {
          status: { $in: ["approved", "active"] },
          isDeleted: { $ne: true },
        }),
      ]);
      categoryNames = categories.map((c) => c.name);

      const filter: Record<string, unknown> = {
        status: { $in: ["approved", "active"] },
        isDeleted: { $ne: true },
      };

      if (maxPrice !== undefined || minPrice !== undefined) {
        filter.price = {
          ...(minPrice !== undefined ? { $gte: minPrice } : {}),
          ...(maxPrice !== undefined ? { $lte: maxPrice } : {}),
        };
      }

      const matchedCategory = categories.find((category) => {
        const name = category.name.toLowerCase();
        return (
          lower.includes(name) ||
          name.split(/\s+/).some((word) => word.length > 3 && lower.includes(word.replace(/s$/, "")))
        );
      });
      if (matchedCategory) {
        filter.categoryId = matchedCategory._id;
      }

      const matchedLocation = (dbLocations as string[]).find((location) => {
        const loc = location.toLowerCase();
        const head = loc.split(",")[0].trim();
        return lower.includes(loc) || (head.length > 2 && lower.includes(head));
      });
      if (matchedLocation) {
        filter.location = {
          $regex: escapeRegex(matchedLocation.split(",")[0].trim()),
          $options: "i",
        };
      }

      const candidates = await Listing.find(filter)
        .populate("categoryId", "name")
        .sort({ isFeatured: -1, createdAt: -1 })
        .limit(50)
        .lean();

      const keywords = lower
        .replace(/[^a-z0-9\s-]/g, " ")
        .split(/\s+/)
        .filter(
          (word) =>
            word.length >= 3 &&
            !STOP_WORDS.has(word) &&
            !/^\d+$/.test(word) &&
            !categoryNames.some((name) => name.toLowerCase().includes(word)) &&
            !(matchedLocation?.toLowerCase().includes(word) ?? false)
        );

      const scored = candidates.map((item) => {
        const cat = item.categoryId as unknown as {
          _id?: unknown;
          name?: string;
        } | null;
        const title = item.title.toLowerCase();
        const description = item.description.toLowerCase();
        let score = item.isFeatured ? 1 : 0;
        for (const keyword of keywords) {
          if (title.includes(keyword)) score += 3;
          if (description.includes(keyword)) score += 1;
          if (cat?.name?.toLowerCase().includes(keyword)) score += 2;
        }
        return { item, cat, score };
      });

      const hasKeywordMatch =
        keywords.length > 0 && scored.some((entry) => entry.score > 1);
      const selected = (hasKeywordMatch
        ? scored.filter((entry) => entry.score > 1)
        : scored
      )
        .sort((a, b) => b.score - a.score || a.item.price - b.item.price)
        .slice(0, 6);

      listings = selected.map(({ item, cat }) => ({
        _id: item._id,
        title: item.title,
        price: item.price,
        condition: item.condition,
        location: item.location,
        images: item.images,
        categoryId: cat?._id ?? item.categoryId,
        category: cat?.name ?? "General",
        description: item.description,
        isFeatured: item.isFeatured,
      }));
    } catch (error) {
      // DB unavailable: still answer FAQ-style instead of crashing.
      console.error(
        "AI assistant listing lookup failed:",
        error instanceof Error ? error.message : error
      );
      listings = [];
    }

    const geminiReply = await askGemini(message, listings, categoryNames);
    const reply = (geminiReply ?? fallbackReply(message, listings, maxPrice)).replace(/\*\*/g, "");

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "AI assistant replied",
      data: {
        reply,
        listings: listings.map((listing) => ({
          _id: listing._id,
          title: listing.title,
          price: listing.price,
          condition: listing.condition,
          location: listing.location,
          images: listing.images,
          categoryId: listing.categoryId,
          category: listing.category,
          isFeatured: listing.isFeatured,
        })),
      },
    });
  })
);

export const AiRoutes = router;
