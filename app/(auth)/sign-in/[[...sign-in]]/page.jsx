import { SignIn } from "@clerk/nextjs";

const Page = () => {
  return (
    <div
      style={{
        minHeight: "100vh",
        width: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <SignIn />
    </div>
  );
};

export default Page;