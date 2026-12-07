import type { PublicMenuItem } from "@hojaverde/contracts";
import type { ImageSourcePropType } from "react-native";

const localDishImages: Record<string, ImageSourcePropType> = {
  "arroz con pollo": require("../../assets/menu/arroz-con-pollo.png"),
  "bandeja paisa": require("../../assets/menu/bandeja-paisa.png"),
  "chuleta de cerdo": require("../../assets/menu/chuleta-de-cerdo.png"),
  tacos: require("../../assets/menu/tacos.png"),
};

export function getDishImageSource(
  dish: Pick<PublicMenuItem, "imageUrl" | "name">,
): ImageSourcePropType | undefined {
  if (dish.imageUrl) return { uri: dish.imageUrl };
  return localDishImages[dish.name.trim().toLocaleLowerCase()];
}
