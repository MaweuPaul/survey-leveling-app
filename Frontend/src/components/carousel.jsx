import React from 'react';
import Slider from 'react-slick';
import 'slick-carousel/slick/slick.css';
import 'slick-carousel/slick/slick-theme.css';

const Carousel = () => {
  // Using a single placeholder image from Unsplash
  const imageUrl =
    'https://images.unsplash.com/photo-1633356122544-f134324a6cee?q=80&w=2070&auto=format&fit=crop';

  const slides = [
    {
      id: 1,
      image: imageUrl,
      title: 'Capturing Moments',
      description: 'Creating Memories',
    },
    {
      id: 2,
      image: imageUrl,
      title: 'Share Your Story',
      description: 'With The World',
    },
    {
      id: 3,
      image: imageUrl,
      title: 'Join Our Community',
      description: 'Connect with Others',
    },
  ];

  const settings = {
    dots: true,
    infinite: true,
    speed: 800,
    slidesToShow: 1,
    slidesToScroll: 1,
    autoplay: true,
    autoplaySpeed: 5000,
    fade: true,
    arrows: false,
    pauseOnHover: false,
    appendDots: (dots) => (
      <div className="custom-dots">
        <ul>{dots}</ul>
      </div>
    ),
    customPaging: () => <div className="custom-dot"></div>,
  };

  return (
    <div className="carousel-wrapper p-9 *: w-[800px]  h-screen relative overflow-hidden">
      {/* Logo */}
      <div className="absolute top-10 left-10 z-20">
        <span className="text-white text-xl font-bold">Logo</span>
      </div>

      {/* Back button */}
      <div className="absolute top-10 right-10 z-20">
        <button className="text-white hover:bg-white/10 px-4 py-2 rounded-lg transition-colors">
          Back to website →
        </button>
      </div>

      <Slider {...settings}>
        {slides.map((slide) => (
          <div key={slide.id} className="relative h-screen rounded-md">
            {/* Background Image */}
            <div
              className="absolute inset-0 bg-cover rounded-xl   bg-center transition-transform duration-[2s]"
              style={{
                backgroundImage: `url(${slide.image})`,
              }}
            />

            {/* Content */}
            <div className="relative h-full flex flex-col items-center justify-center">
              <div className="text-center text-white space-y-4 animate-fadeIn">
                <h2 className="text-5xl font-bold tracking-tight">
                  {slide.title}
                </h2>
                <p className="text-xl font-light">{slide.description}</p>
              </div>
            </div>
          </div>
        ))}
      </Slider>
    </div>
  );
};

export default Carousel;
