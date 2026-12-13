/** What the idol edit form shows and saves */
export interface IdolEditData {
  slug: string;
  name: string;
  category: string;
  aliases: string[];
  summary: string;
  draft: boolean;
  imageUrl: string | null;
  imageCredit: string | null;
  imageSource: string | null;
}
