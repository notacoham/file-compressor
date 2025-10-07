import { ImageToWebPConverter } from "../../components";

export const Home = () => {
  return (
    <div className="min-h-screen bg-gray-100 py-8">
      <ImageToWebPConverter quality={0.85} />
    </div>
  );
};
