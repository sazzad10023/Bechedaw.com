import { Request, Response } from "express";
import { HTTP_STATUS } from "../../constants/httpStatus";
import { AppError } from "../../utils/AppError";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { UserServices } from "./user.service";

const getMyProfile = catchAsync(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(HTTP_STATUS.UNAUTHORIZED, "Authentication required");
  }
  const result = await UserServices.getSingleUser(req.user.id);
  sendResponse(res, {
    statusCode: HTTP_STATUS.OK,
    message: "Profile fetched successfully",
    data: result,
  });
});

const updateMyProfile = catchAsync(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(HTTP_STATUS.UNAUTHORIZED, "Authentication required");
  }

  const { name, profileImage, phone, address, businessName, businessDescription } = req.body;
  const safeUpdate: Record<string, unknown> = {};
  if (name !== undefined) safeUpdate.name = name;
  if (profileImage !== undefined) safeUpdate.profileImage = profileImage;
  if (phone !== undefined) safeUpdate.phone = phone;
  if (address !== undefined) safeUpdate.address = address;
  if (req.user.role === "seller") {
    if (businessName !== undefined) safeUpdate.businessName = businessName;
    if (businessDescription !== undefined) safeUpdate.businessDescription = businessDescription;
  }

  const result = await UserServices.updateUser(req.user.id, safeUpdate);
  sendResponse(res, {
    statusCode: HTTP_STATUS.OK,
    message: "Profile updated successfully",
    data: result,
  });
});

const getAllUsers = catchAsync(async (_req: Request, res: Response) => {
  const result = await UserServices.getAllUsers();
  sendResponse(res, {
    statusCode: HTTP_STATUS.OK,
    message: "Users fetched successfully",
    data: result,
  });
});

const getSingleUser = catchAsync(async (req: Request, res: Response) => {
  const result = await UserServices.getSingleUser(req.params.id as string);
  sendResponse(res, {
    statusCode: HTTP_STATUS.OK,
    message: "User fetched successfully",
    data: result,
  });
});

const updateUser = catchAsync(async (req: Request, res: Response) => {
  const result = await UserServices.updateUser(req.params.id as string, req.body);
  sendResponse(res, {
    statusCode: HTTP_STATUS.OK,
    message: "User updated successfully",
    data: result,
  });
});

const deleteUser = catchAsync(async (req: Request, res: Response) => {
  const result = await UserServices.deleteUser(req.params.id as string);
  sendResponse(res, {
    statusCode: HTTP_STATUS.OK,
    message: "User deleted successfully",
    data: result,
  });
});

export const UserControllers = {
  getMyProfile,
  updateMyProfile,
  getAllUsers,
  getSingleUser,
  updateUser,
  deleteUser,
};
