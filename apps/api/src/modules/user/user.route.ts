import { Router } from "express";
import { requireRole, verifyAuth } from "../../middlewares/auth.middleware";
import { UserControllers } from "./user.controller";

const router = Router();

// Authenticated user's own profile (prevents IDOR)
router.get("/me", verifyAuth, UserControllers.getMyProfile);
router.patch("/me", verifyAuth, UserControllers.updateMyProfile);

// Authenticated user's wishlist (populated approved listings)
router.get("/me/wishlist", verifyAuth, UserControllers.getMyWishlist);
router.post("/me/wishlist", verifyAuth, UserControllers.addToMyWishlist);
router.post(
  "/me/wishlist/:listingId",
  verifyAuth,
  UserControllers.addToMyWishlist
);
router.delete(
  "/me/wishlist/:listingId",
  verifyAuth,
  UserControllers.removeFromMyWishlist
);

// Admin-only user management
router.get("/", verifyAuth, requireRole("admin"), UserControllers.getAllUsers);
router.get("/:id", verifyAuth, requireRole("admin"), UserControllers.getSingleUser);
router.patch("/:id", verifyAuth, requireRole("admin"), UserControllers.updateUser);
router.delete("/:id", verifyAuth, requireRole("admin"), UserControllers.deleteUser);

export const UserRoutes = router;
