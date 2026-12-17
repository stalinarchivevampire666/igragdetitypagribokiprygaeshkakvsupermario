import Foundation
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers
func fail(_ reason:String) -> Never { FileHandle.standardError.write(Data((reason+"\n").utf8)); exit(1) }
guard CommandLine.arguments.count == 3 else { fail("Expected source and destination.") }
let src=URL(fileURLWithPath:CommandLine.arguments[1]), dst=URL(fileURLWithPath:CommandLine.arguments[2])
guard let source=CGImageSourceCreateWithURL(src as CFURL,nil),
      let image=CGImageSourceCreateImageAtIndex(source,0,nil),
      let space=CGColorSpace(name:CGColorSpace.sRGB),
      let ctx=CGContext(data:nil,width:image.width,height:image.height,bitsPerComponent:8,bytesPerRow:0,space:space,bitmapInfo:CGImageAlphaInfo.noneSkipLast.rawValue)
else { fail("Cannot decode screenshot.") }
ctx.setFillColor(red:0,green:0,blue:0,alpha:1)
let rect=CGRect(x:0,y:0,width:image.width,height:image.height)
ctx.fill(rect); ctx.draw(image,in:rect)
guard let rgb=ctx.makeImage(), let writer=CGImageDestinationCreateWithURL(dst as CFURL,UTType.png.identifier as CFString,1,nil) else { fail("Cannot create opaque screenshot.") }
CGImageDestinationAddImage(writer,rgb,nil)
guard CGImageDestinationFinalize(writer) else { fail("Cannot write opaque screenshot.") }
