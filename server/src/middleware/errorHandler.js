export function errorHandler(error,_req,res,next){
  if(res.headersSent)return next(error);

  console.error(error);
  const isInvalidJson=error.type==='entity.parse.failed';
  const status=error.code===11000
    ?409
    :isInvalidJson||error.name==='ValidationError'||error.name==='CastError'
      ?400
      :500;
  const message=status===500?'Server error':isInvalidJson?'Invalid JSON request':error.message;
  res.status(status).json({message});
}
