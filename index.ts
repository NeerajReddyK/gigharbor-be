import express from "express";
import cors from "cors";
import {router as indexRouter} from "./routes/index"

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json());
app.use(cors());
app.use("/api", indexRouter);

app.listen(3000, (error) => {
  if(error) {
    console.error("error: ", error);
  }
  console.log(`listening on port ${PORT}`);
});