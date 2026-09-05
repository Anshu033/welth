import { SignUp } from "@clerk/nextjs";

const Page = () => {
  return (
    <>
      <div
        style={{
          position: "fixed",
          top: "16px",
          left: "16px",
        }}
      >
        Sign up
      </div>

      <div
        style={{
          minHeight: "100vh",
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <SignUp />
      </div>
    </>
  );
};

export default Page;