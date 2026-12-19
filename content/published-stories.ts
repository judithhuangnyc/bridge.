export type TileColor = "navy" | "blue" | "teal" | "terracotta" | "gold" | "ivory";

export type PublishedStory = {
  id: string;
  title: string;
  text: string;
  attribution: string;
  authorizedCountry?: string;
  publishedOn: string;
  color: TileColor;
};

export const publishedStories: readonly PublishedStory[] = [];
