import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const foodCategoryEnum = pgEnum("food_category", [
  "breakfast",
  "lunch",
  "dinner",
  "snacks",
  "curry",
  "drinks",
  "sadhya",
]);

export const oilLevelEnum = pgEnum("oil_level", ["low", "medium", "high"]);

export const mealSlotEnum = pgEnum("meal_slot", [
  "breakfast",
  "lunch",
  "snacks",
  "dinner",
]);

export const genderEnum = pgEnum("gender_type", ["male", "female", "other"]);

export const activityLevelEnum = pgEnum("activity_level", [
  "sedentary",
  "light",
  "moderate",
  "active",
  "very_active",
]);

export const accounts = pgTable(
  "accounts",
  {
    id: serial("id").primaryKey(),
    mobile: text("mobile").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    householdName: text("household_name").notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [uniqueIndex("accounts_mobile_idx").on(table.mobile)],
);

export const familyMembers = pgTable(
  "family_members",
  {
    id: serial("id").primaryKey(),
    accountId: integer("account_id")
      .references(() => accounts.id, { onDelete: "cascade" })
      .notNull(),
    memberKey: text("member_key").notNull().unique(),
    name: text("name").notNull(),
    relation: text("relation").default("Self").notNull(),
    isPrimary: boolean("is_primary").default(false).notNull(),
    age: integer("age"),
    dob: text("dob"), // YYYY-MM-DD for auto-age & birthday wishes
    gender: genderEnum("gender"),
    heightCm: real("height_cm"),
    weightKg: real("weight_kg"),
    activityLevel: activityLevelEnum("activity_level").default("moderate"),
    healthCondition: text("health_condition").default("none"),
    sugarControl: text("sugar_control").default("6months"),
    lastWeightCheckAt: timestamp("last_weight_check_at", { withTimezone: true }),
    lastHeightCheckAt: timestamp("last_height_check_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("family_members_account_idx").on(table.accountId)],
);

export const foods = pgTable("foods", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  nameMl: text("name_ml").notNull(),
  nameEn: text("name_en").notNull(),
  category: foodCategoryEnum("category").notNull(),
  servingUnit: text("serving_unit").notNull(),
  servingUnitMl: text("serving_unit_ml").notNull(),
  calories: integer("calories").notNull(),
  proteinG: real("protein_g").notNull(),
  carbsG: real("carbs_g").notNull(),
  fatG: real("fat_g").notNull(),
  oilLevel: oilLevelEnum("oil_level").notNull(),
  notesMl: text("notes_ml").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const mealLogs = pgTable(
  "meal_logs",
  {
    id: serial("id").primaryKey(),
    userKey: text("user_key").notNull(),
    foodId: integer("food_id").references(() => foods.id, {
      onDelete: "set null",
    }),
    customName: text("custom_name"),
    servingUnit: text("serving_unit").notNull(),
    servingUnitMl: text("serving_unit_ml").notNull(),
    baseCalories: real("base_calories").notNull(),
    baseProteinG: real("base_protein_g").notNull(),
    baseCarbsG: real("base_carbs_g").notNull(),
    baseFatG: real("base_fat_g").notNull(),
    multiplier: real("multiplier").default(1).notNull(),
    oilAdjustment: real("oil_adjustment").default(0).notNull(),
    calculatedCalories: integer("calculated_calories").notNull(),
    calculatedProteinG: real("calculated_protein_g").notNull(),
    calculatedCarbsG: real("calculated_carbs_g").notNull(),
    calculatedFatG: real("calculated_fat_g").notNull(),
    loggedDate: text("logged_date").notNull(),
    mealSlot: mealSlotEnum("meal_slot").notNull(),
    photoUrl: text("photo_url"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("meal_logs_user_date_idx").on(table.userKey, table.loggedDate),
    index("meal_logs_user_key_idx").on(table.userKey),
  ],
);

export const dailyGoals = pgTable("daily_goals", {
  userKey: text("user_key").primaryKey(),
  calorieTarget: integer("calorie_target").default(2000).notNull(),
  proteinTargetG: integer("protein_target_g").default(90).notNull(),
  carbsTargetG: integer("carbs_target_g").default(230).notNull(),
  fatTargetG: integer("fat_target_g").default(65).notNull(),
});

export type Account = typeof accounts.$inferSelect;
export type FamilyMember = typeof familyMembers.$inferSelect;
export type Food = typeof foods.$inferSelect;
export type NewFood = typeof foods.$inferInsert;
export type MealLog = typeof mealLogs.$inferSelect;
export type DailyGoal = typeof dailyGoals.$inferSelect;