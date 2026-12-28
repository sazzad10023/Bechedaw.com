/**
 * Idempotent seed script for Bechedaw.com.
 *
 * Run with: npm run seed --workspace=@bechedaw/api
 *
 * What it does:
 * 1. Upserts the starter categories.
 * 2. Signs up admin/user/seller test accounts through the web app's
 *    BetterAuth HTTP API (so password hashing/session records are real),
 *    then promotes roles/sellerStatus directly in MongoDB.
 * 3. Upserts ~12 approved (some featured) demo listings for the seller,
 *    plus one pending listing awaiting admin approval.
 *
 * If the web app is not reachable, categories are still seeded and clear
 * instructions are printed. Safe to re-run: everything is upserted by a
 * natural key (category name, user email, listing title + seller).
 */
import mongoose from "mongoose";
import connectDB, { disconnectDB } from "./config/db";
import env from "./config/env";
import { Category } from "./modules/category/category.model";
import { Listing } from "./modules/listing/listing.model";
import { SellerApplication } from "./modules/sellerApplication/sellerApplication.model";
import { User } from "./modules/user/user.model";

const unsplash = (photoId: string): string =>
  `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=900&q=80`;

const CATEGORIES = [
  {
    name: "Electronics",
    description: "Phones, laptops, gadgets and accessories",
    image: unsplash("photo-1498049794561-7780e7231661"),
  },
  {
    name: "Furniture",
    description: "Sofas, beds, desks and home furniture",
    image: unsplash("photo-1555041469-a586c61ea9bc"),
  },
  {
    name: "Vehicles",
    description: "Cars, motorcycles and bicycles",
    image: unsplash("photo-1503376780353-7e6692767b70"),
  },
  {
    name: "Books",
    description: "Textbooks, novels and study materials",
    image: unsplash("photo-1512820790803-83ca734da794"),
  },
  {
    name: "Fashion",
    description: "Clothing, shoes, watches and accessories",
    image: unsplash("photo-1445205170230-053b83016050"),
  },
  {
    name: "Home Appliances",
    description: "TVs, fridges, washing machines and kitchen appliances",
    image: unsplash("photo-1556911220-bff31c812dba"),
  },
];

interface SeedAccount {
  name: string;
  email: string;
  password: string;
  role: "admin" | "user" | "seller";
  profileImage: string;
}

const ACCOUNTS: SeedAccount[] = [
  {
    name: "Bechedaw Admin",
    email: process.env.ADMIN_EMAIL || "admin@bechedaw.com",
    password: process.env.ADMIN_PASSWORD || "Admin123",
    role: "admin",
    profileImage: "https://randomuser.me/api/portraits/men/32.jpg",
  },
  {
    name: "Demo Buyer",
    email: process.env.USER_EMAIL || "user@bechedaw.com",
    password: process.env.USER_PASSWORD || "User123",
    role: "user",
    profileImage: "https://randomuser.me/api/portraits/women/44.jpg",
  },
  {
    name: "Demo Seller",
    email: process.env.SELLER_EMAIL || "seller@bechedaw.com",
    password: process.env.SELLER_PASSWORD || "Seller123",
    role: "seller",
    profileImage: "https://randomuser.me/api/portraits/men/75.jpg",
  },
];

interface SeedListing {
  title: string;
  description: string;
  images: string[];
  price: number;
  category: string;
  condition: "new" | "like-new" | "used" | "refurbished";
  location: string;
  status: "approved" | "pending";
  isFeatured: boolean;
}

const LISTINGS: SeedListing[] = [
  {
    title: "iPhone 12 (128GB, Pacific Blue) - Battery 89%",
    description:
      "Used for about 2 years, always with cover and tempered glass. Battery health 89%, Face ID and True Tone working perfectly. Box and original cable included. Selling because I upgraded.",
    images: [unsplash("photo-1592750475338-74cb14b21085")],
    price: 38500,
    category: "Electronics",
    condition: "used",
    location: "Dhaka, Mirpur",
    status: "approved",
    isFeatured: true,
  },
  {
    title: "MacBook Air M1 (8GB RAM, 256GB SSD)",
    description:
      "Apple MacBook Air with M1 chip, cycle count under 300. No dents or scratches, keyboard and screen are spotless. Ideal for students and office work. Charger included.",
    images: [unsplash("photo-1517336714731-489689fd1ca8")],
    price: 68500,
    category: "Electronics",
    condition: "like-new",
    location: "Dhaka, Uttara",
    status: "approved",
    isFeatured: true,
  },
  {
    title: "Sony WH-1000XM4 Wireless Noise Cancelling Headphones",
    description:
      "Industry-leading noise cancellation, 30-hour battery backup. Used carefully for a year, ear cushions are still fresh. Carry case and cable included.",
    images: [unsplash("photo-1505740420928-5e560c06d30e")],
    price: 18500,
    category: "Electronics",
    condition: "used",
    location: "Chattogram",
    status: "approved",
    isFeatured: false,
  },
  {
    title: "3-Seater Fabric Sofa - Light Grey",
    description:
      "Comfortable 3-seater sofa from a smoke-free, pet-free home. Foam is still firm, no stains or tears. Buyer needs to arrange pickup from Mirpur DOHS.",
    images: [unsplash("photo-1555041469-a586c61ea9bc")],
    price: 24000,
    category: "Furniture",
    condition: "used",
    location: "Dhaka, Mirpur",
    status: "approved",
    isFeatured: true,
  },
  {
    title: "Wooden Study Desk with Chair",
    description:
      "Solid wood study desk with two drawers and a matching chair. Perfect for students preparing for admission tests. Minor scratches on the side, otherwise very sturdy.",
    images: [unsplash("photo-1518455027359-f3f8164ba6bd")],
    price: 8500,
    category: "Furniture",
    condition: "used",
    location: "Rajshahi",
    status: "approved",
    isFeatured: false,
  },
  {
    title: "Toyota Corolla GLI 2015 (Octane, First Owner)",
    description:
      "First-owner Toyota Corolla GLI, octane driven, all papers up to date (tax token and fitness). AC super cool, no accident history, engine condition excellent. Serious buyers only please.",
    images: [unsplash("photo-1621007947382-bb3c3994e3fb")],
    price: 1450000,
    category: "Vehicles",
    condition: "used",
    location: "Dhaka, Dhanmondi",
    status: "approved",
    isFeatured: true,
  },
  {
    title: "Bajaj Pulsar NS160 (2021 Model)",
    description:
      "Pulsar NS160 in great condition, run only 18,500 km. Both tyres are almost new, recently serviced. Digital number plate and smart card available, name transfer possible anytime.",
    images: [unsplash("photo-1558981403-c5f9899a28bc")],
    price: 165000,
    category: "Vehicles",
    condition: "used",
    location: "Khulna",
    status: "approved",
    isFeatured: false,
  },
  {
    title: "Phoenix 26-inch Mountain Bicycle",
    description:
      "Lightweight Phoenix MTB with 21-speed Shimano gears. Brakes and chain recently replaced. Great for daily commuting or campus rides.",
    images: [unsplash("photo-1485965120184-e220f721d03e")],
    price: 9500,
    category: "Vehicles",
    condition: "used",
    location: "Sylhet",
    status: "approved",
    isFeatured: false,
  },
  {
    title: "HSC Science Books Bundle (Physics, Chemistry, Math)",
    description:
      "Complete HSC science set: Physics 1st & 2nd paper, Chemistry, Higher Math and Biology. Highlighted in a few chapters but all pages intact. Great for HSC 2026 candidates.",
    images: [unsplash("photo-1544716278-ca5e3f4abd8c")],
    price: 1800,
    category: "Books",
    condition: "used",
    location: "Dhaka, Farmgate",
    status: "approved",
    isFeatured: false,
  },
  {
    title: "Men's Leather Jacket (Size L)",
    description:
      "Genuine leather jacket bought last winter, worn only a few times. Warm inner lining, no cracks or peeling. Size L, fits height 5'8\"-5'11\".",
    images: [unsplash("photo-1551028719-00167b16eac5")],
    price: 3500,
    category: "Fashion",
    condition: "like-new",
    location: "Narayanganj",
    status: "approved",
    isFeatured: false,
  },
  {
    title: "Nike Running Shoes (UK 9) - Almost New",
    description:
      "Original Nike running shoes, UK 9. Worn twice indoors, sole is like new. Selling because the size is slightly tight for me. Box available.",
    images: [unsplash("photo-1542291026-7eec264c27ff")],
    price: 6200,
    category: "Fashion",
    condition: "like-new",
    location: "Dhaka, Banani",
    status: "approved",
    isFeatured: true,
  },
  {
    title: "Samsung 43-inch Crystal 4K Smart TV",
    description:
      "Samsung Crystal UHD 4K Smart TV with HDR10+. Panel has no dead pixels or lines, remote and wall mount included. Selling due to shifting abroad.",
    images: [unsplash("photo-1593359677879-a4bb92f829d1")],
    price: 42000,
    category: "Home Appliances",
    condition: "used",
    location: "Gazipur",
    status: "approved",
    isFeatured: true,
  },
  {
    title: "Walton 7kg Front-Load Washing Machine",
    description:
      "Walton front-load washing machine, 7kg capacity. Motor and drum in perfect condition, washes quietly. Around 3 years old, used by a small family.",
    images: [unsplash("photo-1626806787461-102c1bfaaea1")],
    price: 28000,
    category: "Home Appliances",
    condition: "used",
    location: "Cumilla",
    status: "approved",
    isFeatured: false,
  },
  {
    title: "Canon EOS 200D DSLR with 18-55mm Lens",
    description:
      "Canon EOS 200D with kit lens, shutter count under 12k. Sensor is clean, includes battery, charger, camera bag and 32GB memory card.",
    images: [unsplash("photo-1526170375885-4d8ecf77b99f")],
    price: 45000,
    category: "Electronics",
    condition: "used",
    location: "Dhaka, Mohammadpur",
    status: "pending",
    isFeatured: false,
  },
];

const signUpViaWeb = async (account: SeedAccount): Promise<boolean> => {
  try {
    const response = await fetch(`${env.WEB_URL}/api/auth/sign-up/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: env.WEB_URL },
      body: JSON.stringify({
        name: account.name,
        email: account.email,
        profileImage: account.profileImage,
        image: account.profileImage,
        password: account.password,
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (response.ok) {
      console.log(`  signed up ${account.email} via web auth API`);
      return true;
    }

    // Already registered is fine; anything else is reported but not fatal.
    const text = await response.text().catch(() => "");
    console.log(
      `  sign-up for ${account.email} returned HTTP ${response.status}` +
        (text ? ` (${text.slice(0, 120)})` : "") +
        " — continuing, the account may already exist"
    );
    return false;
  } catch (error) {
    console.log(
      `  could not reach web app at ${env.WEB_URL} for ${account.email}: ` +
        (error instanceof Error ? error.message : String(error))
    );
    return false;
  }
};

const seed = async (): Promise<void> => {
  await connectDB();

  console.log("Seeding categories...");
  const categoryByName = new Map<string, mongoose.Types.ObjectId>();
  for (const category of CATEGORIES) {
    const doc = await Category.findOneAndUpdate(
      { name: category.name },
      { $set: { ...category, isActive: true } },
      { upsert: true, new: true }
    );
    categoryByName.set(category.name, doc._id);
    console.log(`  category: ${category.name}`);
  }

  console.log("Seeding test accounts via web BetterAuth API...");
  const usersByRole = new Map<string, InstanceType<typeof User>>();
  for (const account of ACCOUNTS) {
    await signUpViaWeb(account);

    const user = await User.findOne({ email: account.email.toLowerCase() });
    if (!user) {
      console.log(`  user ${account.email} not found in MongoDB yet`);
      continue;
    }

    user.role = account.role;
    if (!user.profileImage) user.profileImage = account.profileImage;
    if (account.role === "seller") {
      user.sellerStatus = "approved";
      user.businessName = user.businessName || "Demo Traders BD";
      user.businessDescription =
        user.businessDescription ||
        "Trusted seller of quality pre-owned electronics, furniture and more across Bangladesh.";
    }
    await user.save();
    usersByRole.set(account.role, user);
    console.log(`  ${account.email} -> role=${account.role}`);
  }

  const seller = usersByRole.get("seller");
  if (!seller) {
    console.log(
      [
        "",
        "Seller account was not created, so demo listings were skipped.",
        "To finish seeding:",
        `  1. Start the web app (expected at ${env.WEB_URL}): npm run dev --workspace=@bechedaw/web`,
        "  2. Make sure the web app and API share the same MongoDB database.",
        "  3. Re-run: npm run seed --workspace=@bechedaw/api",
        "Categories have already been seeded.",
      ].join("\n")
    );
    return;
  }

  await SellerApplication.findOneAndUpdate(
    { userId: seller._id },
    {
      $set: {
        businessName: "Demo Traders BD",
        businessDescription:
          "Trusted seller of quality pre-owned electronics, furniture and more across Bangladesh.",
        nidOrDocument: "DEMO-NID-0001",
        status: "approved",
        reviewedAt: new Date(),
      },
    },
    { upsert: true, new: true }
  );

  console.log("Seeding demo listings...");
  for (const listing of LISTINGS) {
    const categoryId = categoryByName.get(listing.category);
    if (!categoryId) continue;

    const { category: _category, ...rest } = listing;
    void _category;
    await Listing.findOneAndUpdate(
      { title: listing.title, sellerId: seller._id },
      {
        $set: {
          ...rest,
          categoryId,
          sellerId: seller._id,
          isDeleted: false,
        },
        $setOnInsert: { views: 0 },
      },
      { upsert: true, new: true }
    );
    console.log(`  listing (${listing.status}): ${listing.title}`);
  }

  console.log("\nSeed complete. Test accounts:");
  for (const account of ACCOUNTS) {
    console.log(`  ${account.role.padEnd(6)} ${account.email}`);
  }
  console.log(
    "Passwords come from ADMIN_PASSWORD / USER_PASSWORD / SELLER_PASSWORD env vars (documented defaults in apps/api/.env.example)."
  );
};

seed()
  .then(async () => {
    await disconnectDB();
    process.exit(0);
  })
  .catch(async (error: unknown) => {
    console.error(
      "Seed failed:",
      error instanceof Error ? error.message : error
    );
    await disconnectDB().catch(() => undefined);
    process.exit(1);
  });
