// Mock Prisma client for development when Prisma binaries are not available
export interface PrismaRecipe {
  id: string;
  title: string;
  description: string | null;
  ingredients: string;
  instructions: string;
  cookingTime: number | null;
  difficulty: string | null;
  category: string | null;
  tags: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface CreateRecipeData {
  data: {
    title: string;
    description?: string;
    ingredients: string;
    instructions: string;
    cookingTime?: number;
    difficulty?: string;
    category?: string;
    tags?: string | null;
  };
}

interface UpdateRecipeData {
  where: { id: string };
  data: {
    title: string;
    description?: string;
    ingredients: string;
    instructions: string;
    cookingTime?: number;
    difficulty?: string;
    category?: string;
    tags?: string | null;
  };
}

interface DeleteRecipeData {
  where: { id: string };
}

interface FindUniqueData {
  where: { id: string };
}

interface FindManyOptions {
  orderBy?: {
    createdAt?: 'asc' | 'desc';
  };
}

interface MockPrismaClient {
  recipe: {
    findMany: (options?: FindManyOptions) => Promise<PrismaRecipe[]>;
    findUnique: (data: FindUniqueData) => Promise<PrismaRecipe | null>;
    create: (data: CreateRecipeData) => Promise<PrismaRecipe>;
    update: (data: UpdateRecipeData) => Promise<PrismaRecipe>;
    delete: (data: DeleteRecipeData) => Promise<PrismaRecipe>;
  };
}

// Fallback for when Prisma is not available
const createMockPrisma = (): MockPrismaClient => ({
  recipe: {
    findMany: async () => [] as PrismaRecipe[],
    findUnique: async () => null as PrismaRecipe | null,
    create: async (data: CreateRecipeData) => ({
      id: 'mock-id',
      createdAt: new Date(),
      updatedAt: new Date(),
      ...data.data,
    } as PrismaRecipe),
    update: async (data: UpdateRecipeData) => ({
      id: data.where.id,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...data.data,
    } as PrismaRecipe),
    delete: async () => ({} as PrismaRecipe),
  },
});

let prismaClient: MockPrismaClient;

try {
  const PrismaClientModule = await import('../generated/prisma/client');
  const PrismaAdapterModule = await import('@prisma/adapter-better-sqlite3');
  const { PrismaClient } = PrismaClientModule;
  const { PrismaBetterSqlite3 } = PrismaAdapterModule;
  const adapter = new PrismaBetterSqlite3(
    { url: process.env.DATABASE_URL ?? 'file:./dev.db' },
    { timestampFormat: 'unixepoch-ms' },
  );

  const globalForPrisma = globalThis as unknown as {
    prisma: MockPrismaClient | undefined;
  };

  if (globalForPrisma.prisma) {
    prismaClient = globalForPrisma.prisma;
  } else {
    const prisma = new PrismaClient({ adapter });
    prismaClient = {
      recipe: {
        findMany: (options?: FindManyOptions) =>
          prisma.recipe.findMany({ orderBy: options?.orderBy }),
        findUnique: (data: FindUniqueData) => prisma.recipe.findUnique(data),
        create: (data: CreateRecipeData) => prisma.recipe.create(data),
        update: (data: UpdateRecipeData) => prisma.recipe.update(data),
        delete: (data: DeleteRecipeData) => prisma.recipe.delete(data),
      },
    };
  }

  if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prismaClient;
} catch {
  console.warn('Prisma client unavailable, using mock client');
  prismaClient = createMockPrisma();
}

export const prisma = prismaClient;
