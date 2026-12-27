
import { HTTP_STATUS } from "../../constants/httpStatus";
import { AppError } from "../../utils/AppError";
import { Listing } from "../listing/listing.model";
import { User } from "./user.model";
import { IUser } from "./user.interface";


const createUser = async (payload: Partial<IUser>) => {
  const result = await User.create(payload);
  return result;
};


const getAllUsers = async () => {
  const result = await User.find();
  return result;
};


const getSingleUser = async (id: string) => {
  const result = await User.findById(id);
  return result;
};


const updateUser = async (
  id: string,
  payload: Partial<IUser>
) => {
  const result = await User.findByIdAndUpdate(
    id,
    payload,
    {
      new: true,
      runValidators: true,
    }
  );

  return result;
};


const deleteUser = async (id: string) => {
  const result = await User.findByIdAndDelete(id);
  return result;
};


const getWishlist = async (userId: string) => {
  const user = await User.findById(userId)
    .populate({
      path: "wishlist",
      match: { status: { $in: ["approved", "active"] }, isDeleted: { $ne: true } },
      populate: { path: "categoryId", select: "name" },
    })
    .select("wishlist")
    .lean();

  if (!user) {
    throw new AppError(HTTP_STATUS.NOT_FOUND, "User not found");
  }

  // Populate match leaves nulls for sold/removed listings; drop them.
  return (user.wishlist ?? []).filter(Boolean);
};

const addToWishlist = async (userId: string, listingId: string) => {
  const listing = await Listing.findById(listingId).select("status isDeleted");
  if (!listing || listing.isDeleted) {
    throw new AppError(HTTP_STATUS.NOT_FOUND, "Listing not found");
  }
  if (listing.status !== "approved" && listing.status !== "active") {
    throw new AppError(
      HTTP_STATUS.BAD_REQUEST,
      "Only approved listings can be added to the wishlist"
    );
  }

  // $addToSet keeps this idempotent.
  await User.findByIdAndUpdate(userId, {
    $addToSet: { wishlist: listing._id },
  });

  return getWishlist(userId);
};

const removeFromWishlist = async (userId: string, listingId: string) => {
  // Idempotent: removing an item that is not saved is a no-op.
  await User.findByIdAndUpdate(userId, {
    $pull: { wishlist: listingId },
  });

  return getWishlist(userId);
};

export const UserServices = {
  createUser,
  getAllUsers,
  getSingleUser,
  updateUser,
  deleteUser,
  getWishlist,
  addToWishlist,
  removeFromWishlist,
};
