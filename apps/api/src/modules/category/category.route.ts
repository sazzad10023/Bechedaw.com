import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { HTTP_STATUS } from "../../constants/httpStatus";
import { requireRole, verifyAuth } from "../../middlewares/auth.middleware";
import { AppError } from "../../utils/AppError";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { Listing } from "../listing/listing.model";
import { Category } from "./category.model";

const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).optional(),
  image: z.string().url("Valid image URL is required").optional().or(z.literal("")),
  isActive: z.boolean().optional(),
});

const router = Router();

router.get(
  "/",
  catchAsync(async (_req: Request, res: Response) => {
    const categories = await Category.find({ isActive: true })
      .sort({ name: 1 })
      .lean();

    const counts = await Listing.aggregate([
      {
        $match: {
          status: { $in: ["approved", "active"] },
          isDeleted: { $ne: true },
        },
      },
      { $group: { _id: "$categoryId", count: { $sum: 1 } } },
    ]);
    const countByCategory = new Map<string, number>(
      counts.map((row) => [String(row._id), row.count as number])
    );

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Categories fetched successfully",
      data: categories.map((category) => ({
        ...category,
        listingCount: countByCategory.get(category._id.toString()) ?? 0,
      })),
    });
  })
);

router.get(
  "/:id",
  catchAsync(async (req: Request, res: Response) => {
    const category = await Category.findById(req.params.id);
    if (!category) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, "Category not found");
    }
    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Category fetched successfully",
      data: category,
    });
  })
);

router.post(
  "/",
  verifyAuth,
  requireRole("admin"),
  catchAsync(async (req: Request, res: Response) => {
    const parsed = createCategorySchema.parse(req.body);
    const category = await Category.create(parsed);
    sendResponse(res, {
      statusCode: HTTP_STATUS.CREATED,
      message: "Category created successfully",
      data: category,
    });
  })
);

router.patch(
  "/:id",
  verifyAuth,
  requireRole("admin"),
  catchAsync(async (req: Request, res: Response) => {
    const parsed = createCategorySchema.partial().parse(req.body);
    const category = await Category.findByIdAndUpdate(req.params.id, parsed, { new: true });
    if (!category) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, "Category not found");
    }
    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Category updated successfully",
      data: category,
    });
  })
);

router.delete(
  "/:id",
  verifyAuth,
  requireRole("admin"),
  catchAsync(async (req: Request, res: Response) => {
    const attachedCount = await Listing.countDocuments({ categoryId: req.params.id });
    if (attachedCount > 0) {
      throw new AppError(
        HTTP_STATUS.CONFLICT,
        "Cannot delete category while listings are attached to it"
      );
    }
    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, "Category not found");
    }
    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Category deleted successfully",
    });
  })
);

export const CategoryRoutes = router;
