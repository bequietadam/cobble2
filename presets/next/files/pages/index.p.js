export default function Home({ data }) {
  return (
    <div>
      <h1>Hello Next {data}</h1>
    </div>
    );
  }
  
  export function getServerSideProps() {
    return {
      props: { data: "world" },
    }
  }